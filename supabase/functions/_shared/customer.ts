// Minimal shape of the Stripe client this helper needs, so the rule can be unit-tested.
export interface CustomerClient {
  customers: {
    search(params: { query: string; limit: number }): Promise<{ data: { id: string }[] }>;
    create(params: { email?: string; metadata: { userId: string } }): Promise<{ id: string }>;
  };
}

// A billing customer belongs to exactly one account. It is found only by the account id
// the server stored on it, never by email: an email address is a claim, not proof of
// ownership, so matching on it would hand one member's billing record to another account.
export async function resolveOrCreateCustomer(
  stripe: CustomerClient,
  options: { email?: string; userId: string },
): Promise<string> {
  if (!options.userId || !/^[a-zA-Z0-9_-]+$/.test(options.userId)) {
    throw new Error("Invalid userId");
  }
  const found = await stripe.customers.search({
    query: `metadata['userId']:'${options.userId}'`,
    limit: 1,
  });
  if (found.data.length) return found.data[0].id;
  const created = await stripe.customers.create({
    ...(options.email && { email: options.email }),
    metadata: { userId: options.userId },
  });
  return created.id;
}
