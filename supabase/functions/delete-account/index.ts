import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { createClient } from 'npm:@supabase/supabase-js@2';
import { z } from 'npm:zod@3';
import { type StripeEnv, createStripeClient } from '../_shared/stripe.ts';
import { unpaidPayoutBlocksDeletion, isAlreadyEndedSubscriptionError } from '../_shared/accountDeletion.ts';

const schema = z.object({ confirm: z.literal('DELETE') }).strict();
const BUCKETS = ['posts', 'stories', 'profile-videos', 'recruiting-videos', 'podcasts', 'top-five-videos', 'animator-creations', 'post-videos', 'post-music', 'chat-images', 'marketplace'];

// deno-lint-ignore no-explicit-any
async function removeFolder(db: any, bucket: string, folder: string, depth = 0): Promise<void> {
  if (depth > 6) return;
  for (;;) {
    const { data, error } = await db.storage.from(bucket).list(folder, { limit: 1000 });
    if (error) throw error;
    if (!data?.length) return;
    const files = data.filter((e: { id: string | null }) => e.id !== null).map((e: { name: string }) => `${folder}/${e.name}`);
    for (const sub of data.filter((e: { id: string | null }) => e.id === null)) await removeFolder(db, bucket, `${folder}/${sub.name}`, depth + 1);
    if (!files.length) return;
    const removed = await db.storage.from(bucket).remove(files);
    if (removed.error) throw removed.error;
    if (data.length < 1000) return;
  }
}

// A member permanently deletes their own account. The account is always the signed-in caller.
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
    const parsed = schema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return reply({ error: 'Type DELETE to confirm' }, 400);
    const userId = auth.user.id;

    // Money still owed to this member must be settled first, or it could never be paid out.
    const payouts = await db.from('payouts').select('status').eq('user_id', userId);
    if (payouts.error) throw payouts.error;
    if ((payouts.data ?? []).some(p => unpaidPayoutBlocksDeletion(p.status))) {
      return reply({ error: 'payout_pending', message: 'You have a payout in progress. You can delete your account once it has been paid.' }, 409);
    }

    // Stop every recurring charge tied to this account before anything is removed.
    const [own, memberships] = await Promise.all([
      db.from('subscriptions').select('stripe_subscription_id,environment').eq('user_id', userId).neq('status', 'canceled'),
      db.from('creator_memberships').select('stripe_subscription_id,environment').or(`fan_id.eq.${userId},creator_id.eq.${userId}`).neq('status', 'canceled'),
    ]);
    if (own.error) throw own.error;
    if (memberships.error) throw memberships.error;
    for (const sub of [...(own.data ?? []), ...(memberships.data ?? [])]) {
      if (sub.environment !== 'sandbox' && sub.environment !== 'live') continue;
      try {
        await createStripeClient(sub.environment as StripeEnv).subscriptions.cancel(sub.stripe_subscription_id);
      } catch (e) {
        if (!isAlreadyEndedSubscriptionError(e)) {
          console.error('delete-account: subscription cancel failed');
          return reply({ error: 'billing_cancel_failed', message: 'We could not cancel a subscription, so nothing was deleted. Please try again.' }, 502);
        }
      }
    }

    const wiped = await db.rpc('delete_member_data', { _user_id: userId });
    if (wiped.error) throw wiped.error;
    for (const bucket of BUCKETS) await removeFolder(db, bucket, userId);
    const removed = await db.auth.admin.deleteUser(userId);
    if (removed.error) throw removed.error;
    return reply({ deleted: true });
  } catch (e) {
    console.error('delete-account error:', e instanceof Error ? e.message : 'unknown');
    return reply({ error: 'Account could not be deleted. Please try again.' }, 500);
  }
});
