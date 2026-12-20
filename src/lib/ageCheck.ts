// Minimum age to hold an account. Keep in step with public.minimum_member_age() in the database.
export const MIN_MEMBER_AGE = 10;

const BLOCK_KEY = 'usportz_age_block_until';
const BLOCK_MS = 24 * 60 * 60 * 1000;

/** Whole years between a YYYY-MM-DD birth date and today; null when the date is not a real one. */
export function ageFromBirthDate(value: string, today: Date = new Date()): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value ?? '');
  if (!m) return null;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const birth = new Date(y, mo - 1, d);
  if (birth.getFullYear() !== y || birth.getMonth() !== mo - 1 || birth.getDate() !== d) return null;
  let age = today.getFullYear() - y;
  if (today.getMonth() < mo - 1 || (today.getMonth() === mo - 1 && today.getDate() < d)) age -= 1;
  return age;
}

export const tooYoungMessage = `You must be at least ${MIN_MEMBER_AGE} years old to use U⚡️Sportz.`;

/** The reason a birth date is refused, or null when it is accepted. */
export function birthDateProblem(value: string, today: Date = new Date()): string | null {
  if (!value) return 'Enter your date of birth';
  const age = ageFromBirthDate(value, today);
  if (age === null || age < 0 || age > 120) return 'Enter a valid date of birth';
  if (age < MIN_MEMBER_AGE) return tooYoungMessage;
  return null;
}

// After an under-age answer the form stays closed on this device for a day,
// so the date cannot simply be changed and tried again.
export function rememberUnderAge() {
  try { localStorage.setItem(BLOCK_KEY, String(Date.now() + BLOCK_MS)); } catch { /* storage unavailable */ }
}
export function underAgeBlocked(): boolean {
  try { return Number(localStorage.getItem(BLOCK_KEY) ?? 0) > Date.now(); } catch { return false; }
}
