-- Cloud (SAM 2) object tracking: entitlement lookup for the clip allowance, a job table that ties a
-- prediction to the member who started it, and a private bucket for the clip being tracked.
-- Service-role only except where stated. Never changes prices or purchases.

-- What a member has actually bought, using the same rules as has_fx_access (refunded purchases do not count).
CREATE OR REPLACE FUNCTION public.tracking_entitlements(p_user uuid, p_env text DEFAULT 'sandbox')
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT jsonb_build_object(
    'member',
      EXISTS (SELECT 1 FROM auth.users u JOIN public.founding100_applications a ON lower(trim(a.email)) = lower(trim(u.email))
              WHERE u.id = p_user AND u.email_confirmed_at IS NOT NULL AND a.status = 'selected')
      OR EXISTS (SELECT 1 FROM public.subscriptions s
              WHERE s.user_id = p_user AND s.environment = p_env AND s.price_id = 'fx_pro_monthly'
                AND ((s.status IN ('active','trialing','past_due') AND (s.current_period_end IS NULL OR s.current_period_end > now()))
                  OR (s.status = 'canceled' AND s.current_period_end > now()))),
    'pack',
      EXISTS (SELECT 1 FROM public.fx_purchases f
              WHERE f.user_id = p_user AND f.environment = p_env AND f.price_id = 'fx_pro_pack_onetime' AND f.refunded_at IS NULL),
    'skin_tier',
      CASE
        WHEN EXISTS (SELECT 1 FROM public.fx_purchases f WHERE f.user_id = p_user AND f.environment = p_env AND f.price_id = 'skin_elite_onetime' AND f.refunded_at IS NULL) THEN 'elite'
        WHEN EXISTS (SELECT 1 FROM public.fx_purchases f WHERE f.user_id = p_user AND f.environment = p_env AND f.price_id = 'skin_pro_onetime' AND f.refunded_at IS NULL) THEN 'pro'
        WHEN EXISTS (SELECT 1 FROM public.fx_purchases f WHERE f.user_id = p_user AND f.environment = p_env AND f.price_id = 'skin_starter_onetime' AND f.refunded_at IS NULL) THEN 'starter'
        ELSE 'free'
      END
  );
$$;
REVOKE ALL ON FUNCTION public.tracking_entitlements(uuid, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.tracking_entitlements(uuid, text) TO service_role;

-- One row per tracking attempt. The function writes it; members can only read their own.
CREATE TABLE IF NOT EXISTS public.tracking_jobs (
  job_id uuid PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  prediction_id text,
  status text NOT NULL DEFAULT 'starting' CHECK (status IN ('starting','running','succeeded','failed')),
  input_path text NOT NULL,
  error text,
  created_at timestamptz NOT NULL DEFAULT now(),
  finished_at timestamptz
);
CREATE INDEX IF NOT EXISTS tracking_jobs_user_created_idx ON public.tracking_jobs (user_id, created_at DESC);
ALTER TABLE public.tracking_jobs ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Members read own tracking jobs" ON public.tracking_jobs;
CREATE POLICY "Members read own tracking jobs" ON public.tracking_jobs FOR SELECT TO authenticated USING (user_id = auth.uid());
REVOKE ALL ON public.tracking_jobs FROM PUBLIC, anon;
REVOKE INSERT, UPDATE, DELETE ON public.tracking_jobs FROM authenticated;
GRANT SELECT ON public.tracking_jobs TO authenticated;
GRANT ALL ON public.tracking_jobs TO service_role;

-- Private bucket for the clip being tracked: members write and read only inside their own folder.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('tracking-inputs', 'tracking-inputs', false, 52428800, ARRAY['video/mp4','video/quicktime','video/webm'])
ON CONFLICT (id) DO UPDATE SET public = false, file_size_limit = 52428800, allowed_mime_types = EXCLUDED.allowed_mime_types;
DROP POLICY IF EXISTS "Members upload tracking inputs to own folder" ON storage.objects;
CREATE POLICY "Members upload tracking inputs to own folder" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'tracking-inputs' AND (storage.foldername(name))[1] = auth.uid()::text);
DROP POLICY IF EXISTS "Members read own tracking inputs" ON storage.objects;
CREATE POLICY "Members read own tracking inputs" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'tracking-inputs' AND (storage.foldername(name))[1] = auth.uid()::text);
DROP POLICY IF EXISTS "Members delete own tracking inputs" ON storage.objects;
CREATE POLICY "Members delete own tracking inputs" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'tracking-inputs' AND (storage.foldername(name))[1] = auth.uid()::text);
