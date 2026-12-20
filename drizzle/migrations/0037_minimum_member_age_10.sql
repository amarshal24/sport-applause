CREATE OR REPLACE FUNCTION public.minimum_member_age()
RETURNS integer LANGUAGE sql IMMUTABLE SET search_path = public AS $$ SELECT 10 $$;

DROP POLICY "Members read their own birth date" ON public.member_birth_dates;
CREATE POLICY "Members read their own birth date" ON public.member_birth_dates
  FOR SELECT TO authenticated USING (user_id = (select auth.uid()));