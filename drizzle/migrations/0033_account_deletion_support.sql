-- Payment ledgers must outlive the account: stop cascading deletes from auth.users into them.
DO $$
DECLARE r record;
BEGIN
  FOR r IN SELECT conrelid::regclass AS tbl, conname FROM pg_constraint
    WHERE contype = 'f' AND confrelid = 'auth.users'::regclass
      AND conrelid IN ('public.podcast_payments'::regclass, 'public.payouts'::regclass, 'public.fx_purchases'::regclass,
                       'public.subscriptions'::regclass, 'public.creator_memberships'::regclass)
  LOOP
    EXECUTE format('ALTER TABLE %s DROP CONSTRAINT %I', r.tbl, r.conname);
  END LOOP;
END $$;

CREATE FUNCTION public.delete_member_data(_user_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF _user_id IS NULL THEN RAISE EXCEPTION 'Member required'; END IF;
  -- Billing: keep the records, end the access they describe.
  UPDATE public.subscriptions SET status = 'canceled', cancel_at_period_end = false, updated_at = now() WHERE user_id = _user_id AND status <> 'canceled';
  UPDATE public.creator_memberships SET status = 'canceled', cancel_at_period_end = false WHERE (fan_id = _user_id OR creator_id = _user_id) AND status <> 'canceled';
  -- Personal content and activity not removed by the profile cascade.
  DELETE FROM public.animator_creations WHERE user_id = _user_id;
  DELETE FROM public.app_invites WHERE inviter_id = _user_id;
  UPDATE public.app_invites SET used_by = NULL WHERE used_by = _user_id;
  DELETE FROM public.chat_message_reactions WHERE user_id = _user_id;
  DELETE FROM public.chat_messages WHERE sender_id = _user_id OR recipient_id = _user_id;
  DELETE FROM public.comparison_history WHERE user_id = _user_id;
  DELETE FROM public.friendships WHERE user_id = _user_id OR friend_id = _user_id;
  DELETE FROM public.game_sessions WHERE user_id = _user_id;
  DELETE FROM public.user_achievements WHERE user_id = _user_id;
  DELETE FROM public.user_daily_challenges WHERE user_id = _user_id;
  DELETE FROM public.multiplayer_matches WHERE host_id = _user_id OR guest_id = _user_id;
  DELETE FROM public.stream_highlights WHERE user_id = _user_id;
  DELETE FROM public.live_streams WHERE user_id = _user_id;
  DELETE FROM public.marketplace_listings WHERE user_id = _user_id;
  DELETE FROM public.post_reactions WHERE user_id = _user_id;
  DELETE FROM public.post_views WHERE viewer_id = _user_id;
  DELETE FROM public.recruiter_interests WHERE recruiter_id = _user_id OR athlete_id = _user_id;
  DELETE FROM public.saved_searches WHERE user_id = _user_id;
  DELETE FROM public.story_reactions WHERE user_id = _user_id;
  DELETE FROM public.video_drafts WHERE user_id = _user_id;
  DELETE FROM public.watch_later WHERE user_id = _user_id;
  DELETE FROM public.podcasts WHERE user_id = _user_id;
  DELETE FROM public.creator_game_review_reports WHERE reporter_id = _user_id;
  DELETE FROM public.creator_game_reviews WHERE buyer_id = _user_id;
  DELETE FROM public.creator_game_launch_tokens WHERE buyer_id = _user_id;
  -- Creator games: remove unsold listings; sold ones stay as hidden sales records without a launch address.
  DELETE FROM public.creator_game_builds WHERE creator_id = _user_id;
  DELETE FROM public.creator_games g WHERE g.creator_id = _user_id
    AND NOT EXISTS (SELECT 1 FROM public.creator_game_orders o WHERE o.game_id = g.id)
    AND NOT EXISTS (SELECT 1 FROM public.creator_game_sales s WHERE s.game_id = g.id)
    AND NOT EXISTS (SELECT 1 FROM public.game_test_runs t WHERE t.game_id = g.id);
  UPDATE public.creator_games SET status = 'rejected' WHERE creator_id = _user_id AND status <> 'rejected';
END $$;
REVOKE EXECUTE ON FUNCTION public.delete_member_data(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.delete_member_data(uuid) TO service_role;