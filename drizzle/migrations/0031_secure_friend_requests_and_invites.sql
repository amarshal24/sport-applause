DROP POLICY IF EXISTS "Users can update their friendships" ON public.friendships;
DROP POLICY IF EXISTS "Users can send friend requests" ON public.friendships;
CREATE POLICY "Users can send pending friend requests" ON public.friendships
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id AND user_id <> friend_id AND status = 'pending' AND accepted_at IS NULL);

CREATE OR REPLACE FUNCTION public.accept_friend_request(_friendship_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in required'; END IF;
  UPDATE public.friendships SET status = 'accepted', accepted_at = now()
  WHERE id = _friendship_id AND friend_id = auth.uid() AND status = 'pending';
  IF NOT FOUND THEN RAISE EXCEPTION 'Friend request not found'; END IF;
END $$;
REVOKE EXECUTE ON FUNCTION public.accept_friend_request(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.accept_friend_request(uuid) TO authenticated, service_role;

DROP POLICY IF EXISTS "Invitees can claim invites addressed to them" ON public.app_invites;
DROP POLICY IF EXISTS "Users can update their invites" ON public.app_invites;
CREATE POLICY "Inviters can update their pending invites" ON public.app_invites
  FOR UPDATE TO authenticated
  USING (auth.uid() = inviter_id AND status = 'pending' AND used_by IS NULL)
  WITH CHECK (auth.uid() = inviter_id AND status IN ('pending','cancelled') AND used_by IS NULL);

CREATE OR REPLACE FUNCTION public.redeem_app_invite(_invite_code text)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE inv public.app_invites; me uuid := auth.uid(); my_email text; proven boolean;
BEGIN
  IF me IS NULL THEN RAISE EXCEPTION 'Sign in required'; END IF;
  IF _invite_code IS NULL OR char_length(_invite_code) NOT BETWEEN 4 AND 64 THEN RETURN 'not_found'; END IF;
  SELECT * INTO inv FROM public.app_invites
   WHERE invite_code = upper(btrim(_invite_code)) AND status = 'pending' AND used_by IS NULL FOR UPDATE;
  IF NOT FOUND THEN RETURN 'not_found'; END IF;
  IF inv.inviter_id = me THEN RETURN 'own_invite'; END IF;
  IF public.is_suspended(me) OR public.is_blocked_between(me, inv.inviter_id) THEN RETURN 'not_found'; END IF;
  IF inv.invitee_email IS NOT NULL THEN
    SELECT lower(btrim(u.email)),
           u.email_confirmed_at IS NOT NULL AND (
             u.confirmation_sent_at IS NOT NULL
             OR EXISTS (SELECT 1 FROM auth.identities i WHERE i.user_id = u.id AND i.provider <> 'email'
                        AND lower(i.identity_data->>'email') = lower(btrim(u.email))
                        AND coalesce(i.identity_data->>'email_verified','false') = 'true'))
      INTO my_email, proven FROM auth.users u WHERE u.id = me;
    IF my_email IS DISTINCT FROM lower(btrim(inv.invitee_email)) THEN RETURN 'not_found'; END IF;
    IF NOT coalesce(proven, false) THEN RETURN 'email_unverified'; END IF;
  END IF;
  UPDATE public.app_invites SET status = 'used', used_by = me, used_at = now() WHERE id = inv.id;
  UPDATE public.friendships SET status = 'accepted', accepted_at = coalesce(accepted_at, now())
   WHERE (user_id = me AND friend_id = inv.inviter_id) OR (user_id = inv.inviter_id AND friend_id = me);
  IF NOT FOUND THEN
    INSERT INTO public.friendships(user_id, friend_id, status, accepted_at) VALUES (me, inv.inviter_id, 'accepted', now());
  END IF;
  RETURN 'ok';
END $$;
REVOKE EXECUTE ON FUNCTION public.redeem_app_invite(text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.redeem_app_invite(text) TO authenticated, service_role;