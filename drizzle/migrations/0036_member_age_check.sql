-- Single source of the minimum age on the server; keep in step with MIN_MEMBER_AGE in src/lib/ageCheck.ts.
CREATE OR REPLACE FUNCTION public.minimum_member_age()
RETURNS integer LANGUAGE sql IMMUTABLE SET search_path = public AS $$ SELECT 13 $$;

CREATE OR REPLACE FUNCTION public.birth_date_problem(_birth_date date)
RETURNS text LANGUAGE sql STABLE SET search_path = public AS $$
  SELECT CASE
    WHEN _birth_date IS NULL OR _birth_date > current_date OR _birth_date < current_date - interval '120 years' THEN 'invalid'
    WHEN date_part('year', age(current_date, _birth_date)) < public.minimum_member_age() THEN 'too_young'
    ELSE NULL
  END
$$;

-- Kept off profiles because other members can read profiles.
CREATE TABLE public.member_birth_dates (
  user_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  birth_date date NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.member_birth_dates TO authenticated;
GRANT ALL ON public.member_birth_dates TO service_role;
ALTER TABLE public.member_birth_dates ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members read their own birth date" ON public.member_birth_dates
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.set_my_birth_date(_birth_date date)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  _problem text;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Not signed in';
  END IF;
  _problem := public.birth_date_problem(_birth_date);
  IF _problem IS NOT NULL THEN
    RETURN _problem;
  END IF;
  INSERT INTO public.member_birth_dates (user_id, birth_date)
  VALUES (auth.uid(), _birth_date)
  ON CONFLICT (user_id) DO NOTHING;
  RETURN 'ok';
END;
$$;
REVOKE ALL ON FUNCTION public.set_my_birth_date(date) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.set_my_birth_date(date) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $function$
DECLARE
  _raw text := new.raw_user_meta_data->>'birth_date';
  _birth_date date;
  _problem text;
BEGIN
  IF _raw ~ '^\d{4}-\d{2}-\d{2}$' THEN
    BEGIN
      _birth_date := _raw::date;
    EXCEPTION WHEN others THEN
      _birth_date := NULL;
    END;
  END IF;
  IF _birth_date IS NOT NULL THEN
    _problem := public.birth_date_problem(_birth_date);
    IF _problem = 'too_young' THEN
      RAISE EXCEPTION 'You must be at least % years old to create an account', public.minimum_member_age();
    END IF;
  END IF;

  INSERT INTO public.profiles (id, username, full_name, avatar_url, sports)
  VALUES (
    new.id,
    COALESCE(new.raw_user_meta_data->>'username', split_part(new.email, '@', 1)),
    COALESCE(new.raw_user_meta_data->>'full_name', ''),
    COALESCE(new.raw_user_meta_data->>'avatar_url', ''),
    COALESCE(
      ARRAY(SELECT jsonb_array_elements_text(new.raw_user_meta_data->'sports')),
      '{}'::text[]
    )
  );

  -- No valid date (Google, Apple or phone sign-up): the app asks for it before letting the member in.
  IF _birth_date IS NOT NULL AND _problem IS NULL THEN
    INSERT INTO public.member_birth_dates (user_id, birth_date) VALUES (new.id, _birth_date);
  END IF;
  RETURN new;
END;
$function$;