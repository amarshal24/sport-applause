-- 1. Play sessions (service-only)
CREATE TABLE public.game_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  game_id text NOT NULL,
  match_id uuid REFERENCES public.multiplayer_matches(id) ON DELETE SET NULL,
  started_at timestamptz NOT NULL DEFAULT now(),
  finished_at timestamptz,
  score integer
);
GRANT ALL ON public.game_sessions TO service_role;
ALTER TABLE public.game_sessions ENABLE ROW LEVEL SECURITY;
CREATE INDEX game_sessions_user_started_idx ON public.game_sessions(user_id, started_at DESC);

ALTER TABLE public.multiplayer_matches
  ADD COLUMN host_finished_at timestamptz,
  ADD COLUMN guest_finished_at timestamptz;

-- 2. Highest score a game allows after a given play time (-1 = too short, NULL = unknown game)
CREATE FUNCTION public.game_score_limit(_game_id text, _elapsed numeric)
RETURNS integer LANGUAGE sql IMMUTABLE SET search_path TO 'public' AS $$
  SELECT CASE WHEN _elapsed < r.min_s THEN -1 ELSE least(r.cap, floor(_elapsed * r.rate)::integer) END
  FROM (VALUES
    ('basketball',150,25,6.0),('hockey',150,25,6.0),('baseball',150,25,6.0),
    ('volleyball',300,25,12.0),('football',250,25,10.0),
    ('soccer',5,5,1.0),('golf',90,15,3.0),('tennis',1000,3,2.0)
  ) r(g,cap,min_s,rate) WHERE r.g = _game_id;
$$;
REVOKE EXECUTE ON FUNCTION public.game_score_limit(text, numeric) FROM PUBLIC, anon, authenticated;

-- 3. Start a play
CREATE FUNCTION public.start_game_session(_game_id text, _match_id uuid DEFAULT NULL)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE me uuid := auth.uid(); sid uuid;
BEGIN
  IF me IS NULL OR public.is_suspended(me) THEN RAISE EXCEPTION 'Sign in required'; END IF;
  IF public.game_score_limit(_game_id, 0) IS NULL THEN RAISE EXCEPTION 'Unknown game'; END IF;
  IF (SELECT count(*) FROM public.game_sessions WHERE user_id = me AND started_at > now() - interval '10 minutes') >= 60 THEN
    RAISE EXCEPTION 'Too many games started, try again shortly';
  END IF;
  IF _match_id IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM public.multiplayer_matches m WHERE m.id = _match_id AND m.game_id = _game_id AND m.status = 'playing'
      AND ((m.host_id = me AND m.host_finished_at IS NULL) OR (m.guest_id = me AND m.guest_finished_at IS NULL))
  ) THEN RAISE EXCEPTION 'Match unavailable'; END IF;
  INSERT INTO public.game_sessions(user_id, game_id, match_id) VALUES (me, _game_id, _match_id) RETURNING id INTO sid;
  RETURN sid;
END $$;
REVOKE EXECUTE ON FUNCTION public.start_game_session(text, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.start_game_session(text, uuid) TO authenticated, service_role;

-- 4. Finish a play: the server records score, achievements, challenge progress and match result
CREATE FUNCTION public.finish_game_session(_session_id uuid, _score integer, _streak integer DEFAULT 0)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE me uuid := auth.uid(); s public.game_sessions; elapsed numeric; lim integer;
  best integer; total integer; plays integer; streak integer; unlocked text[];
  c public.daily_challenges; was_done boolean; now_done boolean := false; m public.multiplayer_matches;
BEGIN
  IF me IS NULL OR public.is_suspended(me) THEN RAISE EXCEPTION 'Sign in required'; END IF;
  SELECT * INTO s FROM public.game_sessions WHERE id = _session_id AND user_id = me AND finished_at IS NULL FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Game session not found'; END IF;
  elapsed := extract(epoch FROM now() - s.started_at);
  IF elapsed > 1800 THEN RAISE EXCEPTION 'Game session expired'; END IF;
  lim := public.game_score_limit(s.game_id, elapsed);
  IF _score IS NULL OR _score < 0 OR lim IS NULL OR _score > lim THEN RAISE EXCEPTION 'Score rejected'; END IF;
  streak := least(greatest(coalesce(_streak, 0), 0), _score);
  UPDATE public.game_sessions SET finished_at = now(), score = _score WHERE id = s.id;

  INSERT INTO public.game_scores(user_id, game_id, score) VALUES (me, s.game_id, _score)
  ON CONFLICT (user_id, game_id) DO UPDATE SET score = greatest(public.game_scores.score, EXCLUDED.score)
  RETURNING score INTO best;
  SELECT coalesce(sum(score), 0)::integer INTO total FROM public.game_scores WHERE user_id = me;
  SELECT count(*)::integer INTO plays FROM public.game_sessions WHERE user_id = me AND finished_at IS NOT NULL;

  WITH earned AS (
    INSERT INTO public.user_achievements(user_id, achievement_id)
    SELECT me, a.id FROM (VALUES
      ('first_point', total >= 1), ('score_50', best >= 50), ('score_100', best >= 100), ('score_200', best >= 200),
      ('rookie', plays >= 5), ('dedicated', plays >= 25), ('veteran', plays >= 100),
      ('streak_3', streak >= 3), ('streak_5', streak >= 5), ('streak_10', streak >= 10),
      ('basketball_master', s.game_id = 'basketball' AND best >= 75), ('soccer_star', s.game_id = 'soccer' AND best >= 60),
      ('football_pro', s.game_id = 'football' AND best >= 80), ('tennis_ace', s.game_id = 'tennis' AND best >= 50),
      ('hockey_legend', s.game_id = 'hockey' AND best >= 70), ('baseball_champ', s.game_id = 'baseball' AND best >= 60),
      ('golf_master', s.game_id = 'golf' AND best >= 40), ('volleyball_king', s.game_id = 'volleyball' AND best >= 80),
      ('all_rounder', total >= 500), ('sports_legend', total >= 2000)
    ) a(id, ok) WHERE a.ok
    ON CONFLICT (user_id, achievement_id) DO NOTHING
    RETURNING achievement_id
  ) SELECT coalesce(array_agg(achievement_id), '{}') INTO unlocked FROM earned;

  SELECT * INTO c FROM public.daily_challenges WHERE game_id = s.game_id AND challenge_date = (now() AT TIME ZONE 'utc')::date LIMIT 1;
  IF FOUND THEN
    SELECT completed INTO was_done FROM public.user_daily_challenges WHERE user_id = me AND challenge_id = c.id;
    INSERT INTO public.user_daily_challenges(user_id, challenge_id, score, completed, completed_at)
    VALUES (me, c.id, _score, _score >= c.target_score, CASE WHEN _score >= c.target_score THEN now() END)
    ON CONFLICT (user_id, challenge_id) DO UPDATE SET
      score = greatest(public.user_daily_challenges.score, EXCLUDED.score),
      completed = public.user_daily_challenges.completed OR EXCLUDED.completed,
      completed_at = coalesce(public.user_daily_challenges.completed_at, EXCLUDED.completed_at);
    now_done := _score >= c.target_score AND NOT coalesce(was_done, false);
  END IF;

  IF s.match_id IS NOT NULL THEN
    SELECT * INTO m FROM public.multiplayer_matches WHERE id = s.match_id AND status = 'playing' FOR UPDATE;
    IF FOUND AND m.host_id = me AND m.host_finished_at IS NULL THEN
      UPDATE public.multiplayer_matches SET host_score = _score, host_finished_at = now() WHERE id = m.id;
    ELSIF FOUND AND m.guest_id = me AND m.guest_finished_at IS NULL THEN
      UPDATE public.multiplayer_matches SET guest_score = _score, guest_finished_at = now() WHERE id = m.id;
    END IF;
    UPDATE public.multiplayer_matches SET status = 'finished', ended_at = now(),
      winner_id = CASE WHEN host_score > guest_score THEN host_id WHEN guest_score > host_score THEN guest_id END
    WHERE id = s.match_id AND status = 'playing' AND host_finished_at IS NOT NULL AND guest_finished_at IS NOT NULL;
  END IF;

  RETURN jsonb_build_object('best_score', best, 'new_achievements', to_jsonb(unlocked),
    'challenge_completed', now_done, 'reward_points', CASE WHEN now_done THEN c.reward_points ELSE 0 END);
END $$;
REVOKE EXECUTE ON FUNCTION public.finish_game_session(uuid, integer, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.finish_game_session(uuid, integer, integer) TO authenticated, service_role;

-- 5. Join a match
CREATE FUNCTION public.join_multiplayer_match(_match_id uuid)
RETURNS public.multiplayer_matches LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE me uuid := auth.uid(); m public.multiplayer_matches;
BEGIN
  IF me IS NULL OR public.is_suspended(me) THEN RAISE EXCEPTION 'Sign in required'; END IF;
  UPDATE public.multiplayer_matches SET guest_id = me, status = 'playing', started_at = now()
  WHERE id = _match_id AND status = 'waiting' AND guest_id IS NULL AND host_id <> me
    AND NOT public.is_blocked_between(me, host_id)
  RETURNING * INTO m;
  IF NOT FOUND THEN RAISE EXCEPTION 'Match unavailable'; END IF;
  RETURN m;
END $$;
REVOKE EXECUTE ON FUNCTION public.join_multiplayer_match(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.join_multiplayer_match(uuid) TO authenticated, service_role;

-- 6. Remove direct writes
DROP POLICY "Users can insert their own scores" ON public.game_scores;
DROP POLICY "Users can update their own scores" ON public.game_scores;
DROP POLICY "Users can insert their own achievements" ON public.user_achievements;
DROP POLICY "Users can insert their own challenge progress" ON public.user_daily_challenges;
DROP POLICY "Users can update their own challenge progress" ON public.user_daily_challenges;
DROP POLICY "Participants can update their matches" ON public.multiplayer_matches;
DROP POLICY "Players can join waiting matches" ON public.multiplayer_matches;
DROP POLICY "Users can create matches" ON public.multiplayer_matches;
CREATE POLICY "Members create their own waiting matches" ON public.multiplayer_matches FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = host_id AND status = 'waiting' AND guest_id IS NULL AND winner_id IS NULL
    AND coalesce(host_score, 0) = 0 AND coalesce(guest_score, 0) = 0 AND started_at IS NULL AND ended_at IS NULL
    AND host_finished_at IS NULL AND guest_finished_at IS NULL AND NOT public.is_suspended(auth.uid()));
REVOKE INSERT, UPDATE, DELETE ON public.game_scores, public.user_achievements, public.user_daily_challenges FROM anon, authenticated;
REVOKE UPDATE ON public.multiplayer_matches FROM anon, authenticated;

-- 7. Invite codes are always server-generated
CREATE FUNCTION public.set_app_invite_code() RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public' AS $$
BEGIN
  NEW.invite_code := upper(substr(replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', ''), 1, 24));
  RETURN NEW;
END $$;
ALTER TABLE public.app_invites ALTER COLUMN invite_code SET DEFAULT '';
CREATE TRIGGER set_app_invite_code BEFORE INSERT ON public.app_invites FOR EACH ROW EXECUTE FUNCTION public.set_app_invite_code();

-- 8. Posts: no blanket read rule
DROP POLICY "Posts are viewable by everyone" ON public.posts;
CREATE POLICY "Members view posts from visible authors" ON public.posts FOR SELECT TO authenticated
  USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'moderator')
    OR (NOT public.is_suspended(user_id) AND NOT public.is_blocked_between(auth.uid(), user_id)));