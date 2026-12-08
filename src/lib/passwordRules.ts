// Rules for choosing a NEW password (sign-up and password reset). Sign-in never uses these, so existing
// members with older, shorter passwords can still sign in and are not locked out.
export const MIN_PASSWORD_LENGTH = 8;
export const MAX_PASSWORD_LENGTH = 128;

// Small blocklist of the most common passwords that satisfy a length rule. Not a substitute for
// Supabase's leaked-password protection, which should also be enabled in the project's auth settings.
const COMMON = new Set([
  "password", "password1", "password12", "password123", "passw0rd", "12345678", "123456789", "1234567890",
  "qwerty123", "qwertyuiop", "iloveyou", "letmein123", "welcome1", "welcome123", "admin123", "abc12345",
  "football", "basketball", "baseball", "11111111", "00000000", "usportz", "usportz123",
]);

/** Returns a user-facing error, or null when the password is acceptable. */
export function validateNewPassword(password: string, email?: string): string | null {
  if (password.length < MIN_PASSWORD_LENGTH) return `Password must be at least ${MIN_PASSWORD_LENGTH} characters`;
  if (password.length > MAX_PASSWORD_LENGTH) return `Password must be ${MAX_PASSWORD_LENGTH} characters or fewer`;
  const lower = password.toLowerCase();
  if (COMMON.has(lower)) return "That password is too common. Choose something harder to guess";
  if (/^(.)\1+$/.test(password)) return "Password cannot be a single repeated character";
  const local = email?.trim().toLowerCase().split("@")[0] ?? "";
  if (local.length >= 4 && lower.includes(local)) return "Password cannot contain your email name";
  return null;
}
