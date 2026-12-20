/** Passwords people pick so often that they are guessed first. Compared in lower case. */
const COMMON_PASSWORDS = new Set([
  "password", "password1", "password12", "password123", "passw0rd", "p@ssword", "p@ssw0rd",
  "12345678", "123456789", "1234567890", "87654321", "11111111", "00000000", "12341234", "11223344",
  "qwertyui", "qwertyuiop", "qwerty123", "1q2w3e4r", "1qaz2wsx", "asdfghjk", "asdfghjkl", "zxcvbnm1",
  "abcd1234", "abc12345", "abcdefgh", "a1b2c3d4", "iloveyou", "iloveyou1", "letmein1", "welcome1",
  "welcome123", "admin123", "administrator", "sunshine", "princess", "football", "football1",
  "baseball", "baseball1", "basketball", "superman", "trustno1", "starwars", "whatever", "computer",
  "michael1", "jordan23", "liverpool", "changeme", "usportz1", "usportz123",
]);

/** The rule for every NEW password (sign-up and reset): 8–128 characters and not a very common one. Sign-in is never checked, so existing members keep access. */
export function newPasswordProblem(password: string): string | null {
  if (password.length < 8) return "Password must be at least 8 characters";
  if (password.length > 128) return "Password must be 128 characters or fewer";
  if (COMMON_PASSWORDS.has(password.toLowerCase()) || /^(.)\1+$/.test(password)) {
    return "That password is too common. Please choose a different one";
  }
  return null;
}

/** Returns the problem with a new password, or null when it can be saved. Same rule as sign-up. */
export function validateNewPassword(password: string, confirm: string): string | null {
  const problem = newPasswordProblem(password);
  if (problem) return problem;
  if (password !== confirm) return "The two passwords don't match";
  return null;
}
