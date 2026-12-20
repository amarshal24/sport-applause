-- Per-user daily limit for the paid AI helper endpoints (generate-motivation, athlete-matcher,
-- music-recommendations). Sign-in alone is not a cost control: any free account could otherwise
-- call them without limit. The edge function passes the limit in; clients have no access to this
-- table or function. One counter row per user, endpoint and UTC day; the increment is a single
-- atomic upsert, so parallel requests cannot exceed the limit.

CREATE TABLE IF NOT EXISTS public.ai_usage (
  user_id    uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  endpoint   text NOT NULL CHECK (length(endpoint) BETWEEN 1 AND 64),
  usage_date date NOT NULL,
  calls      integer NOT NULL DEFAULT 0 CHECK (calls >= 0),
  PRIMARY KEY (user_id, endpoint, usage_date)
);
ALTER TABLE public.ai_usage ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.ai_usage FROM PUBLIC, anon, authenticated;   -- no client policies: service role only

CREATE OR REPLACE FUNCTION public.consume_ai_call(p_user uuid, p_endpoint text, p_limit integer)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _day date := (now() AT TIME ZONE 'utc')::date;
  _calls integer;
BEGIN
  IF p_user IS NULL OR p_endpoint IS NULL OR p_limit IS NULL OR p_limit < 0 THEN
    RAISE EXCEPTION 'AI_LIMIT_BAD_ARGUMENTS' USING ERRCODE = 'invalid_parameter_value';
  END IF;
  IF p_limit = 0 THEN
    RETURN jsonb_build_object('allowed', false, 'calls', 0, 'limit', 0);
  END IF;

  INSERT INTO public.ai_usage AS u (user_id, endpoint, usage_date, calls)
  VALUES (p_user, p_endpoint, _day, 1)
  ON CONFLICT (user_id, endpoint, usage_date)
  DO UPDATE SET calls = u.calls + 1 WHERE u.calls < p_limit
  RETURNING u.calls INTO _calls;

  IF _calls IS NULL THEN
    SELECT calls INTO _calls FROM public.ai_usage WHERE user_id = p_user AND endpoint = p_endpoint AND usage_date = _day;
    RETURN jsonb_build_object('allowed', false, 'calls', _calls, 'limit', p_limit);
  END IF;
  RETURN jsonb_build_object('allowed', true, 'calls', _calls, 'limit', p_limit);
END;
$$;

-- Housekeeping: keeps the table small. Call from a scheduled job.
CREATE OR REPLACE FUNCTION public.purge_old_ai_usage(p_keep_days integer DEFAULT 35)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE _n integer;
BEGIN
  DELETE FROM public.ai_usage WHERE usage_date < ((now() AT TIME ZONE 'utc')::date - GREATEST(p_keep_days, 1));
  GET DIAGNOSTICS _n = ROW_COUNT;
  RETURN _n;
END;
$$;

REVOKE ALL ON FUNCTION public.consume_ai_call(uuid, text, integer) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.purge_old_ai_usage(integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.consume_ai_call(uuid, text, integer) TO service_role;
GRANT EXECUTE ON FUNCTION public.purge_old_ai_usage(integer) TO service_role;
