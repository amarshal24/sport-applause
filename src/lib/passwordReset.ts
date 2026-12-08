/** Returns the problem with a new password, or null when it can be saved. Same length rule as sign-up. */
export function validateNewPassword(password: string, confirm: string): string | null {
  if (password.length < 6) return "Password must be at least 6 characters";
  if (password.length > 128) return "Password must be 128 characters or fewer";
  if (password !== confirm) return "The two passwords don't match";
  return null;
}
