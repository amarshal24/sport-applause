import { test } from 'node:test';
import assert from 'node:assert/strict';
import { unpaidPayoutBlocksDeletion, isAlreadyEndedSubscriptionError } from '../../supabase/functions/_shared/accountDeletion';

test('an account with a payout still in progress cannot be deleted yet', () => {
  for (const status of ['scheduled', 'processing', 'pending']) assert.equal(unpaidPayoutBlocksDeletion(status), true);
  for (const status of ['paid', 'failed']) assert.equal(unpaidPayoutBlocksDeletion(status), false);
});

test('deletion stops when a subscription cannot be cancelled, unless it is already gone', () => {
  assert.equal(isAlreadyEndedSubscriptionError({ code: 'resource_missing' }), true);
  assert.equal(isAlreadyEndedSubscriptionError({ statusCode: 404 }), true);
  assert.equal(isAlreadyEndedSubscriptionError({ statusCode: 500, message: 'Gateway unavailable' }), false);
  assert.equal(isAlreadyEndedSubscriptionError(null), false);
});
