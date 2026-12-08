import { validateNewPassword as validateStrength } from "./passwordRules";

/** Returns the problem with a new password, or null when it can be saved. Same rules as sign-up. */
export function validateNewPassword(password: string, confirm: string, email?: string): string | null {
  const problem = validateStrength(password, email);
  if (problem) return problem;
  if (password !== confirm) return "The two passwords don't match";
  return null;
}
