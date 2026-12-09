import { test } from "node:test";
import assert from "node:assert/strict";
import { isCheckoutPriceAllowed, isTrustedReturnUrl, isFullyRefunded } from "../../supabase/functions/_shared/checkoutCatalog";

test("only FX and skin products can be checked out", () => {
  assert.equal(isCheckoutPriceAllowed("fx_pro_pack_onetime"), true);
  assert.equal(isCheckoutPriceAllowed("skin_elite_onetime"), true);
  assert.equal(isCheckoutPriceAllowed("podcast_tip"), false);
  assert.equal(isCheckoutPriceAllowed(undefined), false);
});

test("return address must be one of the app's own sites and its checkout return page", () => {
  assert.equal(isTrustedReturnUrl("https://usports.lovable.app/checkout/return?session_id=x"), true);
  assert.equal(isTrustedReturnUrl("https://www.usportz.com/checkout/return"), true);
  assert.equal(isTrustedReturnUrl("https://evil.example/checkout/return"), false);
  assert.equal(isTrustedReturnUrl("https://usportz.com.evil.example/checkout/return"), false);
  assert.equal(isTrustedReturnUrl("http://usportz.com/checkout/return"), false);
  assert.equal(isTrustedReturnUrl("https://usports.lovable.app/other"), false);
  assert.equal(isTrustedReturnUrl(undefined), false);
});

test("access is revoked only after a full refund", () => {
  assert.equal(isFullyRefunded(999, 999), true);
  assert.equal(isFullyRefunded(500, 999), false);
});
