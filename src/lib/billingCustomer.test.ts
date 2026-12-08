import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resolveOrCreateCustomer, type CustomerClient } from "../../supabase/functions/_shared/customer";

// Fake billing provider holding one existing customer that belongs to another account.
function fakeStripe(existing: { id: string; email: string; userId: string }[]) {
  const calls: string[] = [];
  const client: CustomerClient & Record<string, unknown> = {
    customers: {
      async search({ query }) {
        calls.push("search");
        return { data: existing.filter((c) => query === `metadata['userId']:'${c.userId}'`).map((c) => ({ id: c.id })) };
      },
      async create(params) {
        calls.push("create");
        existing.push({ id: "cus_new", email: params.email ?? "", userId: params.metadata.userId });
        return { id: "cus_new" };
      },
    },
  };
  return { client, calls };
}

test("an existing billing customer is never handed to a different account that claims the same email", async () => {
  const customers = [{ id: "cus_victim", email: "fan@example.com", userId: "victim-id" }];
  const { client, calls } = fakeStripe(customers);
  const id = await resolveOrCreateCustomer(client, { userId: "attacker-id", email: "fan@example.com" });
  assert.equal(id, "cus_new");
  assert.deepEqual(customers[0], { id: "cus_victim", email: "fan@example.com", userId: "victim-id" });
  assert.deepEqual(calls, ["search", "create"]);
});

test("the customer already linked to the same account is reused", async () => {
  const { client, calls } = fakeStripe([{ id: "cus_mine", email: "me@example.com", userId: "my-id" }]);
  assert.equal(await resolveOrCreateCustomer(client, { userId: "my-id", email: "changed@example.com" }), "cus_mine");
  assert.deepEqual(calls, ["search"]);
});

test("a customer lookup without a valid account id is refused", async () => {
  const { client } = fakeStripe([]);
  await assert.rejects(resolveOrCreateCustomer(client, { userId: "", email: "x@example.com" }), /Invalid userId/);
  await assert.rejects(resolveOrCreateCustomer(client, { userId: "a' OR '1", email: "x@example.com" }), /Invalid userId/);
});
