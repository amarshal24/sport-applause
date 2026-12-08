// Rules for a member deleting their own account.

/** A payout that is not finished (paid or failed) is money still in motion; deletion waits for it. */
export function unpaidPayoutBlocksDeletion(status: string): boolean {
  return status !== 'paid' && status !== 'failed';
}

/** Cancelling a subscription the provider no longer has, or already ended, counts as done. */
export function isAlreadyEndedSubscriptionError(error: unknown): boolean {
  const e = error as { code?: string; statusCode?: number; message?: string } | null;
  if (!e) return false;
  return e.code === 'resource_missing' || e.statusCode === 404 || /already.*cancel|No such subscription/i.test(e.message ?? '');
}
