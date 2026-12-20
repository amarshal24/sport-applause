// Pure rules for cloud tracking jobs (no Deno or network), shared by the edge function and unit tests.
export const MAX_CLIP_SECONDS = 20; // keeps one run's GPU time (and cost) bounded
export const MAX_FPS = 60;

export interface StartRequest {
  action: "start"; jobId: string; path: string;
  x: number; y: number; // tapped point, percent of the frame
  startTime: number; // seconds into the uploaded clip where the member tapped
  duration: number; width: number; height: number; fps: number;
}
export type TrackingRequest = StartRequest | { action: "status"; jobId: string };
export type ParsedRequest = { ok: true; value: TrackingRequest } | { ok: false; error: string };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const num = (v: unknown, min: number, max: number) => typeof v === "number" && Number.isFinite(v) && v >= min && v <= max;
const int = (v: unknown, min: number, max: number) => num(v, min, max) && Number.isInteger(v);
const exactly = (o: Record<string, unknown>, keys: string[]) => Object.keys(o).length === keys.length && keys.every((k) => k in o);

/** Strict validation: unknown fields are rejected, every number is bounded. */
export function parseTrackingRequest(body: unknown): ParsedRequest {
  if (!body || typeof body !== "object" || Array.isArray(body)) return { ok: false, error: "Invalid request" };
  const o = body as Record<string, unknown>;
  if (typeof o.jobId !== "string" || !UUID.test(o.jobId)) return { ok: false, error: "Invalid job id" };
  if (o.action === "status") return exactly(o, ["action", "jobId"]) ? { ok: true, value: { action: "status", jobId: o.jobId } } : { ok: false, error: "Invalid request" };
  if (o.action !== "start" || !exactly(o, ["action", "jobId", "path", "x", "y", "startTime", "duration", "width", "height", "fps"])) return { ok: false, error: "Invalid request" };
  if (typeof o.path !== "string" || o.path.length < 3 || o.path.length > 300) return { ok: false, error: "Invalid file path" };
  if (!num(o.x, 0, 100) || !num(o.y, 0, 100)) return { ok: false, error: "Tap position must be inside the video" };
  if (!num(o.duration, 0.1, MAX_CLIP_SECONDS)) return { ok: false, error: `Clips can be up to ${MAX_CLIP_SECONDS} seconds` };
  if (!num(o.startTime, 0, MAX_CLIP_SECONDS) || (o.startTime as number) >= (o.duration as number)) return { ok: false, error: "Tap time must be inside the clip" };
  if (!int(o.width, 16, 8192) || !int(o.height, 16, 8192)) return { ok: false, error: "Invalid video size" };
  if (!num(o.fps, 1, MAX_FPS)) return { ok: false, error: "Invalid frame rate" };
  return { ok: true, value: o as unknown as StartRequest };
}

/** Members may only track files inside their own folder, with no path tricks. */
export function pathBelongsToUser(path: string, userId: string): boolean {
  if (path.includes("..") || path.includes("//") || path.startsWith("/") || path.includes("\\")) return false;
  const parts = path.split("/");
  return parts.length >= 2 && parts[0] === userId && parts.every((p) => p.length > 0);
}

/**
 * Input for meta/sam-2-video, written against the schema of the pinned version:
 * input_video, click_coordinates "[x,y]", click_labels, click_frames, mask_type, output_video, video_fps.
 * The version id comes from configuration (REPLICATE_SAM2_VERSION) because the model has many versions
 * with different field names; it must be one that matches this shape.
 */
export function buildSam2Input(signedUrl: string, r: StartRequest) {
  const px = Math.round((r.x / 100) * r.width), py = Math.round((r.y / 100) * r.height);
  return {
    input_video: signedUrl,
    click_coordinates: `[${px},${py}]`,
    click_labels: "1",
    click_frames: String(Math.round(r.startTime * r.fps)),
    mask_type: "binary",
    output_video: true,
    video_fps: Math.round(r.fps),
  };
}

export type JobStatus = "starting" | "running" | "succeeded" | "failed";
export function mapReplicateStatus(s: string): JobStatus {
  if (s === "succeeded") return "succeeded";
  if (s === "failed" || s === "canceled" || s === "aborted") return "failed";
  if (s === "processing") return "running";
  return "starting";
}

/** Replicate returns a file URL or a list of them; only HTTPS URLs on Replicate's delivery hosts are passed on. */
export function extractOutputUrls(output: unknown): string[] {
  const list = Array.isArray(output) ? output : typeof output === "string" ? [output] : [];
  return list.filter((u): u is string => {
    if (typeof u !== "string") return false;
    try { const url = new URL(u); return url.protocol === "https:" && /(^|\.)replicate\.delivery$/.test(url.hostname); } catch { return false; }
  });
}
