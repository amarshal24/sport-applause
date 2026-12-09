-- 1. Functions that legitimately check another member's suspension read the table directly.
DO $mig$
DECLARE f text; def text; changed text;
BEGIN
  FOREACH f IN ARRAY ARRAY['can_review_creator_game','launch_creator_game','request_creator_game_launch'] LOOP
    SELECT pg_get_functiondef(p.oid) INTO def FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace WHERE n.nspname = 'public' AND p.proname = f;
    changed := replace(def, 'public.is_suspended(g.creator_id)', 'EXISTS(SELECT 1 FROM public.user_suspensions us WHERE us.user_id = g.creator_id)');
    IF changed = def THEN RAISE EXCEPTION 'Expected suspension check not found in %', f; END IF;
    EXECUTE changed;
  END LOOP;
END $mig$;

-- 2. Role check: only about yourself (server-side callers excepted).
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role text)
 RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
  SELECT (coalesce(_user_id = auth.uid(), false) OR coalesce(auth.role(), 'service_role') = 'service_role')
     AND EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role);
$$;

-- 3. Suspension check: only about yourself, or by staff / server-side callers.
CREATE OR REPLACE FUNCTION public.is_suspended(_user_id uuid)
 RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
  SELECT (coalesce(_user_id = auth.uid(), false) OR coalesce(auth.role(), 'service_role') = 'service_role'
          OR public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'moderator'))
     AND EXISTS (SELECT 1 FROM public.user_suspensions WHERE user_id = _user_id);
$$;

-- 4. Block check: only when the caller is one of the two members.
CREATE OR REPLACE FUNCTION public.is_blocked_between(_a uuid, _b uuid)
 RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
  SELECT (coalesce(auth.uid() IN (_a, _b), false) OR coalesce(auth.role(), 'service_role') = 'service_role')
     AND EXISTS (
       SELECT 1 FROM public.user_blocks
       WHERE level = 'blocked'
         AND ((blocker_id = _a AND blocked_id = _b) OR (blocker_id = _b AND blocked_id = _a)));
$$;

-- 5. Content visibility helper for the signed-in member: is this author's content hidden from me?
CREATE FUNCTION public.is_hidden_author(_author uuid)
 RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
  SELECT auth.uid() IS NULL
     OR EXISTS (SELECT 1 FROM public.user_suspensions WHERE user_id = _author)
     OR EXISTS (SELECT 1 FROM public.user_blocks WHERE level = 'blocked'
                AND ((blocker_id = auth.uid() AND blocked_id = _author) OR (blocker_id = _author AND blocked_id = auth.uid())));
$$;
REVOKE ALL ON FUNCTION public.is_hidden_author(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_hidden_author(uuid) TO authenticated, service_role;

DROP POLICY "Members view posts from visible authors" ON public.posts;
CREATE POLICY "Members view posts from visible authors" ON public.posts FOR SELECT TO authenticated
USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'moderator') OR NOT public.is_hidden_author(user_id));

DROP POLICY "Podcasts are viewable by everyone" ON public.podcasts;
CREATE POLICY "Members view podcasts from visible creators" ON public.podcasts FOR SELECT TO authenticated
USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'moderator') OR NOT public.is_hidden_author(user_id));

DROP POLICY "Live streams are viewable by everyone" ON public.live_streams;
CREATE POLICY "Members view streams from visible members" ON public.live_streams FOR SELECT TO authenticated
USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'moderator') OR NOT public.is_hidden_author(user_id));

DROP POLICY "Highlights viewable by everyone" ON public.stream_highlights;
CREATE POLICY "Members view highlights from visible members" ON public.stream_highlights FOR SELECT TO authenticated
USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'moderator') OR NOT public.is_hidden_author(user_id));

DROP POLICY "Top 5 videos are viewable by everyone" ON public.top_five_videos;
CREATE POLICY "Members view top five from visible members" ON public.top_five_videos FOR SELECT TO authenticated
USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'moderator') OR NOT public.is_hidden_author(user_id));

DROP POLICY "Reactions viewable by everyone" ON public.post_reactions;
CREATE POLICY "Members view reactions from visible members" ON public.post_reactions FOR SELECT TO authenticated
USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'moderator') OR NOT public.is_hidden_author(user_id));

-- 6. Paid-access checks: only about yourself.
CREATE OR REPLACE FUNCTION public.has_podcast_access(_user_id uuid, _podcast_id uuid)
 RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
 SELECT _user_id IS NOT NULL
  AND (coalesce(_user_id = auth.uid(), false) OR coalesce(auth.role(), 'service_role') = 'service_role')
  AND (EXISTS(SELECT 1 FROM public.podcasts p WHERE p.id=_podcast_id AND (NOT p.is_premium OR p.user_id=_user_id)) OR EXISTS(SELECT 1 FROM public.podcast_payments pay WHERE pay.podcast_id=_podcast_id AND pay.payer_id=_user_id AND pay.kind='unlock' AND pay.environment='live' AND pay.refunded_cents < pay.amount_cents) OR EXISTS(SELECT 1 FROM public.creator_memberships m JOIN public.podcasts p ON p.id=_podcast_id WHERE m.fan_id=_user_id AND m.creator_id=p.user_id AND m.environment='live' AND ((m.status IN ('active','trialing','past_due') AND (m.current_period_end IS NULL OR m.current_period_end>now())) OR (m.status='canceled' AND m.current_period_end>now()))));
$$;

CREATE OR REPLACE FUNCTION public.can_read_podcast_object(_user_id uuid, _name text)
 RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
  SELECT _user_id IS NOT NULL
    AND (coalesce(_user_id = auth.uid(), false) OR coalesce(auth.role(), 'service_role') = 'service_role')
    AND (
      split_part(_name, '/', 1) = _user_id::text
      OR NOT EXISTS (SELECT 1 FROM public.podcasts p WHERE p.is_premium AND p.audio_url LIKE '%/podcasts/' || _name)
      OR EXISTS (SELECT 1 FROM public.podcasts p WHERE p.audio_url LIKE '%/podcasts/' || _name AND public.has_podcast_access(_user_id, p.id))
    );
$$;
REVOKE EXECUTE ON FUNCTION public.can_read_podcast_object(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.can_read_podcast_object(uuid, text) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.has_fx_access(user_uuid uuid, check_env text DEFAULT 'sandbox'::text)
 RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
SELECT (coalesce(user_uuid = auth.uid(), false) OR coalesce(auth.role(), 'service_role') = 'service_role')
 AND ((user_uuid = auth.uid() AND public.get_my_founder_benefits()) OR EXISTS (SELECT 1 FROM public.fx_purchases WHERE user_id = user_uuid AND environment = check_env AND price_id = 'fx_pro_pack_onetime' AND refunded_at IS NULL) OR EXISTS (SELECT 1 FROM public.subscriptions WHERE user_id = user_uuid AND environment = check_env AND price_id = 'fx_pro_monthly' AND ((status IN ('active','trialing','past_due') AND (current_period_end IS NULL OR current_period_end > now())) OR (status = 'canceled' AND current_period_end > now()))));
$$;

-- 7. Founder benefits need a proven email, and admins cannot approve themselves.
CREATE OR REPLACE FUNCTION public.get_my_founder_benefits()
 RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
 SELECT EXISTS(
   SELECT 1 FROM auth.users u
   JOIN public.founding100_applications a ON lower(trim(a.email)) = lower(trim(u.email))
   WHERE u.id = auth.uid() AND u.email_confirmed_at IS NOT NULL AND a.status = 'selected'
     AND (u.confirmation_sent_at IS NOT NULL
          OR EXISTS (SELECT 1 FROM auth.identities i WHERE i.user_id = u.id AND i.provider <> 'email'
                     AND lower(i.identity_data->>'email') = lower(btrim(u.email))
                     AND coalesce(i.identity_data->>'email_verified','false') = 'true')));
$$;

CREATE FUNCTION public.block_founding100_self_review()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND NEW.status IS DISTINCT FROM OLD.status
     AND EXISTS (SELECT 1 FROM auth.users u WHERE u.id = auth.uid() AND lower(btrim(u.email)) IN (lower(btrim(NEW.email)), lower(btrim(OLD.email)))) THEN
    RAISE EXCEPTION 'Another admin must review your own application';
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.block_founding100_self_review() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER founding100_no_self_review BEFORE UPDATE ON public.founding100_applications
FOR EACH ROW EXECUTE FUNCTION public.block_founding100_self_review();

-- 8. Game preview links re-check that the previewer is still the owner or a reviewer.
CREATE OR REPLACE FUNCTION public.redeem_creator_game_launch(_game_id uuid, _host_key text, _token text)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE d public.creator_game_delivery; launch public.creator_game_launch_tokens;
BEGIN
 SELECT * INTO d FROM public.creator_game_delivery WHERE game_id=_game_id FOR UPDATE;
 IF NOT FOUND OR d.host_key_hash<>encode(sha256(convert_to(_host_key,'UTF8')),'hex') THEN RAISE EXCEPTION 'Invalid host credentials'; END IF;
 UPDATE public.creator_game_launch_tokens SET consumed_at=now() WHERE game_id=_game_id AND token_hash=encode(sha256(convert_to(_token,'UTF8')),'hex') AND delivery_revision=d.revision AND consumed_at IS NULL AND expires_at>now() RETURNING * INTO launch;
 IF NOT FOUND THEN RAISE EXCEPTION 'Launch authorization invalid or expired'; END IF;
 IF EXISTS(SELECT 1 FROM public.user_suspensions WHERE user_id=launch.buyer_id) OR EXISTS(SELECT 1 FROM public.creator_games g JOIN public.user_suspensions s ON s.user_id=g.creator_id WHERE g.id=_game_id) THEN RAISE EXCEPTION 'Game unavailable'; END IF;
 IF launch.preview AND NOT EXISTS(SELECT 1 FROM public.creator_games WHERE id=_game_id AND creator_id=launch.buyer_id)
    AND NOT EXISTS(SELECT 1 FROM public.user_roles WHERE user_id=launch.buyer_id AND role IN ('admin','moderator')) THEN RAISE EXCEPTION 'Preview access revoked'; END IF;
 IF NOT launch.preview AND NOT EXISTS(SELECT 1 FROM public.creator_game_orders WHERE game_id=_game_id AND buyer_id=launch.buyer_id AND environment=launch.environment AND status='paid' AND refunded_cents<amount_cents AND delivery_revision=d.revision) THEN RAISE EXCEPTION 'Purchase access revoked'; END IF;
 UPDATE public.creator_game_delivery SET verified_at=now() WHERE game_id=_game_id;
 RETURN jsonb_build_object('game_id',_game_id,'user_id',launch.buyer_id,'environment',launch.environment,'preview',launch.preview);
END $function$;

-- 9. Trending: signed-in members only, without hidden authors.
CREATE OR REPLACE FUNCTION public.get_trending_highlights(_days integer DEFAULT 7, _sport text DEFAULT NULL::text, _limit integer DEFAULT 30)
 RETURNS TABLE(post_id uuid, user_id uuid, content text, video_url text, image_url text, created_at timestamp with time zone, username text, full_name text, avatar_url text, sports text[], views_count bigint, applause_count bigint, likes_count integer, comments_count integer, score numeric)
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  WITH since AS (SELECT now() - make_interval(days => LEAST(GREATEST(_days, 1), 365)) AS ts)
  SELECT p.id, p.user_id, p.content, p.video_url, p.image_url, p.created_at,
    pr.username, pr.full_name, pr.avatar_url, pr.sports,
    COALESCE(v.cnt, 0), COALESCE(a.cnt, 0), p.likes_count, p.comments_count,
    (COALESCE(v.cnt, 0) * 1.0 + COALESCE(a.cnt, 0) * 5.0)
  FROM public.posts p
  JOIN public.profiles pr ON pr.id = p.user_id
  CROSS JOIN since s
  LEFT JOIN LATERAL (SELECT count(*) AS cnt FROM public.post_views pv WHERE pv.post_id = p.id AND pv.created_at >= s.ts) v ON true
  LEFT JOIN LATERAL (SELECT count(*) AS cnt FROM public.post_reactions rx WHERE rx.post_id = p.id AND rx.emoji = '👏' AND rx.created_at >= s.ts) a ON true
  WHERE auth.uid() IS NOT NULL
    AND (p.user_id = auth.uid() OR NOT public.is_hidden_author(p.user_id))
    AND p.created_at >= s.ts - interval '30 days'
    AND (_sport IS NULL OR pr.sports @> ARRAY[_sport]::text[])
  ORDER BY 15 DESC, p.created_at DESC
  LIMIT LEAST(GREATEST(_limit, 1), 100);
$function$;
REVOKE EXECUTE ON FUNCTION public.get_trending_highlights(integer, text, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_trending_highlights(integer, text, integer) TO authenticated, service_role;

-- 10. One view per member per post.
DELETE FROM public.post_views a USING public.post_views b
WHERE a.post_id = b.post_id AND a.viewer_id = b.viewer_id AND (a.created_at, a.id) > (b.created_at, b.id);
CREATE UNIQUE INDEX post_views_one_per_viewer ON public.post_views (post_id, viewer_id);

-- 11. Listings hidden by moderation stay hidden until staff restore them.
CREATE FUNCTION public.guard_hidden_marketplace_listing()
 RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public'
AS $$
BEGIN
  IF OLD.status = 'hidden' AND NEW.status IS DISTINCT FROM 'hidden' AND auth.uid() IS NOT NULL
     AND NOT (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'moderator')) THEN
    RAISE EXCEPTION 'This listing was hidden by moderation';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER guard_hidden_listing BEFORE UPDATE ON public.marketplace_listings
FOR EACH ROW EXECUTE FUNCTION public.guard_hidden_marketplace_listing();

-- 12. Chat images must be files the sender uploaded to chat.
ALTER TABLE public.chat_messages ADD CONSTRAINT chat_messages_image_is_own_upload
CHECK (image_url IS NULL OR image_url ~ ('^https://[a-z0-9.-]+/storage/v1/object/public/chat-images/' || sender_id::text || '/[A-Za-z0-9._-]+$'));