import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { createClient } from 'npm:@supabase/supabase-js@2';
import { auditDate, readinessAreas, approvalChecklist, releaseStatus, releaseNotice } from './data.ts';

// Launch-readiness notes are internal: they are stored here, not in the browser bundle,
// and returned only after the caller is confirmed as an admin.
Deno.serve(async req => {
  const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return reply({ error: 'Method not allowed' }, 405);
  try {
    const url = Deno.env.get('SUPABASE_URL'), key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    if (!url || !key) throw Error('Configuration unavailable');
    const db = createClient(url, key);
    const { data: auth, error: authError } = await db.auth.getUser(req.headers.get('Authorization')?.replace(/^Bearer /i, '') ?? '');
    if (authError || !auth.user) return reply({ error: 'Sign in required' }, 401);
    const admin = await db.rpc('has_role', { _user_id: auth.user.id, _role: 'admin' });
    if (admin.error || admin.data !== true) return reply({ error: 'Admins only' }, 403);
    return reply({ auditDate, readinessAreas, approvalChecklist, releaseStatus, releaseNotice });
  } catch {
    return reply({ error: 'Launch readiness could not be loaded' }, 500);
  }
});
