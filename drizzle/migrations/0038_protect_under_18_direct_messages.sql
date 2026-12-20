-- Answers only about the signed-in caller: may they send a direct message to this member?
CREATE OR REPLACE FUNCTION public.can_direct_message(_recipient uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT auth.uid() IS NOT NULL AND (
    _recipient = auth.uid()
    -- recipient is 18 or older (no date on file counts as under 18)
    OR coalesce((SELECT b.birth_date <= current_date - interval '18 years' FROM public.member_birth_dates b WHERE b.user_id = _recipient), false)
    -- caller is under 18 too
    OR coalesce((SELECT b.birth_date > current_date - interval '18 years' FROM public.member_birth_dates b WHERE b.user_id = auth.uid()), false)
    OR EXISTS (
      SELECT 1 FROM public.friendships f
      WHERE f.status = 'accepted'
        AND ((f.user_id = auth.uid() AND f.friend_id = _recipient) OR (f.user_id = _recipient AND f.friend_id = auth.uid()))
    )
    OR EXISTS (SELECT 1 FROM public.user_roles r WHERE r.user_id = auth.uid() AND r.role IN ('admin', 'moderator'))
  )
$$;
REVOKE ALL ON FUNCTION public.can_direct_message(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.can_direct_message(uuid) TO authenticated, service_role;

CREATE POLICY "Adults message under-18s only as accepted friends" ON public.chat_messages
  AS RESTRICTIVE FOR INSERT TO authenticated
  WITH CHECK (public.can_direct_message(recipient_id));

CREATE POLICY "Adults message under-18s only as accepted friends" ON public.messages
  AS RESTRICTIVE FOR INSERT TO authenticated
  WITH CHECK (public.can_direct_message(recipient_id));