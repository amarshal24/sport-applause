import { trustedUrlOrigin } from "./trustedOrigins.ts";

// Only these FX / skin products can be bought through the generic checkout.
export const CHECKOUT_PRICE_IDS = [
  "fx_pro_pack_onetime",
  "fx_pro_monthly",
  "skin_starter_onetime",
  "skin_pro_onetime",
  "skin_elite_onetime",
] as const;

export function isCheckoutPriceAllowed(priceId: unknown): priceId is string {
  return typeof priceId === "string" && (CHECKOUT_PRICE_IDS as readonly string[]).includes(priceId);
}

/** Return URL must be on one of this app's own sites and land on the checkout return page. */
export function isTrustedReturnUrl(returnUrl: unknown): boolean {
  return trustedUrlOrigin(returnUrl) !== null && new URL(returnUrl as string).pathname === "/checkout/return";
}

/** A one-time purchase loses access once the charge is fully refunded. */
export function isFullyRefunded(amountRefunded: number, amountCaptured: number): boolean {
  return amountCaptured > 0 && amountRefunded >= amountCaptured;
}
