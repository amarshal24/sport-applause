CREATE OR REPLACE FUNCTION public.can_direct_message(_recipient uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT auth.uid() IS NOT NULL AND (
    _recipient = auth.uid()
    -- recipient is 18 or older (no date on file counts as under 18)
    OR coalesce((SELECT b.birth_date <= current_date - interval '18 years' FROM public.member_birth_dates b WHERE b.user_id = _recipient), false)
    OR EXISTS (
      SELECT 1 FROM public.friendships f
      WHERE f.status = 'accepted'
        AND ((f.user_id = auth.uid() AND f.friend_id = _recipient) OR (f.user_id = _recipient AND f.friend_id = auth.uid()))
    )
    OR EXISTS (SELECT 1 FROM public.user_roles r WHERE r.user_id = auth.uid() AND r.role IN ('admin', 'moderator'))
  )
$$;