import { trustedUrlOrigin } from './trustedOrigins.ts';
export function podcastLiveAllowed(kind: string, enabled: string | undefined) {
  return enabled === 'true' && (kind === 'membership' || kind === 'unlock');
}
export function podcastReturnAllowed(value: unknown) {
  return trustedUrlOrigin(value) !== null && ['/podcasts/thank-you','/checkout/return'].includes(new URL(value as string).pathname);
}
export function invoiceSubscription(invoice: { subscription?: string | null; parent?: { subscription_details?: { subscription?: string | null } | null } | null }) {
  return invoice.parent?.subscription_details?.subscription ?? invoice.subscription ?? null;
}