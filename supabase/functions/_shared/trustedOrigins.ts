// Sites this app is served from. Payment and billing pages may only send a visitor back to one of
// these: the request's Origin header is chosen by the caller, so it cannot prove a site is ours.
const APP_ORIGINS = [
  "https://usportz.com",
  "https://www.usportz.com",
  "https://usports.lovable.app",
  "https://id-preview--00b09037-8500-4a1d-9ae4-a0793977a139.lovable.app",
  "https://00b09037-8500-4a1d-9ae4-a0793977a139.lovableproject.com",
];

export function isTrustedOrigin(origin: unknown): boolean {
  return typeof origin === "string" && APP_ORIGINS.includes(origin);
}

/** Origin of a URL when it is https, has no embedded credentials and belongs to this app; otherwise null. */
export function trustedUrlOrigin(value: unknown): string | null {
  if (typeof value !== "string") return null;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.username || url.password) return null;
    return isTrustedOrigin(url.origin) ? url.origin : null;
  } catch {
    return null;
  }
}
