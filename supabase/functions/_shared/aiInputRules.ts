// Input rules and daily limits for the paid AI helper endpoints. Pure TypeScript so it can be unit-tested.
// Free text never reaches an AI prompt: moods/religions are fixed lists, athlete fields are length- and shape-checked.

export const AI_DAILY_LIMITS = {
  "generate-motivation": 20,
  "athlete-matcher": 10,
  "music-recommendations": 30,
} as const;
export type AiEndpoint = keyof typeof AI_DAILY_LIMITS;

export const MOTIVATION_MOODS = [
  "anxious", "sad", "grateful", "hopeful", "tired", "motivated", "peaceful", "stressed", "confident", "focused",
  "angry", "lonely", "excited", "nervous", "injured", "burned-out", "determined", "defeated", "proud",
  "overwhelmed", "doubtful", "energized", "healing", "fearless",
] as const;
export const MOTIVATION_RELIGIONS = ["christianity", "islam", "judaism", "hinduism", "buddhism", "spiritual"] as const;

type Result<T> = { ok: true; value: T } | { ok: false; error: string };
const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

export interface MotivationInput { mood: string; contentType: "quote" | "prayer"; religion?: string }
export function parseMotivationInput(body: unknown): Result<MotivationInput> {
  if (!isObject(body)) return { ok: false, error: "Invalid request" };
  const { mood, contentType, religion } = body;
  if (typeof mood !== "string" || !(MOTIVATION_MOODS as readonly string[]).includes(mood)) return { ok: false, error: "Invalid mood" };
  if (contentType !== "quote" && contentType !== "prayer") return { ok: false, error: "Invalid content type" };
  if (contentType === "prayer") {
    if (typeof religion !== "string" || !(MOTIVATION_RELIGIONS as readonly string[]).includes(religion)) return { ok: false, error: "Invalid religion" };
    return { ok: true, value: { mood, contentType, religion } };
  }
  return { ok: true, value: { mood, contentType } };
}

export interface AthleteInput { sport: string; height: string; weight: string; position?: string; stats?: Record<string, string | number> }
const SHORT_TEXT = /^[\p{L}\p{N} .,'"&/()\-]{1,40}$/u;
const MEASURE = /^[\p{L}\p{N} .,'"/()\-]{1,20}$/u;
const STAT_KEY = /^[A-Za-z][A-Za-z0-9_]{0,30}$/;
export function parseAthleteInput(body: unknown): Result<AthleteInput> {
  const data = isObject(body) ? body.athleteData : undefined;
  if (!isObject(data)) return { ok: false, error: "Invalid request" };
  const { sport, height, weight, position, stats } = data;
  if (typeof sport !== "string" || !SHORT_TEXT.test(sport.trim())) return { ok: false, error: "Invalid sport" };
  const asMeasure = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? String(v) : typeof v === "string" ? v.trim() : "");
  const h = asMeasure(height), w = asMeasure(weight);
  if (!MEASURE.test(h)) return { ok: false, error: "Invalid height" };
  if (!MEASURE.test(w)) return { ok: false, error: "Invalid weight" };
  const out: AthleteInput = { sport: sport.trim(), height: h, weight: w };
  if (position !== undefined && position !== null && position !== "") {
    if (typeof position !== "string" || !SHORT_TEXT.test(position.trim())) return { ok: false, error: "Invalid position" };
    out.position = position.trim();
  }
  if (stats !== undefined && stats !== null) {
    if (!isObject(stats)) return { ok: false, error: "Invalid stats" };
    const entries = Object.entries(stats);
    if (entries.length > 15) return { ok: false, error: "Too many stats" };
    const clean: Record<string, string | number> = {};
    for (const [k, v] of entries) {
      if (!STAT_KEY.test(k)) return { ok: false, error: "Invalid stat name" };
      if (typeof v === "number" && Number.isFinite(v)) clean[k] = v;
      else if (typeof v === "string" && MEASURE.test(v.trim())) clean[k] = v.trim();
      else return { ok: false, error: "Invalid stat value" };
    }
    if (entries.length) out.stats = clean;
  }
  return { ok: true, value: out };
}
