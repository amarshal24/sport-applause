// Browser side of cloud object tracking: upload the clip, start the job, wait, then turn the returned mask
// video into a TrackPoint path (see maskTrack.ts). Not yet exercised against the real service.
import { Input, BlobSource, ALL_FORMATS, CanvasSink } from "mediabunny";
import { supabase } from "@/integrations/supabase/client";
import type { TrackPoint } from "./objectTracker";
import { trackFromMasks, type MaskFrame } from "./maskTrack";
import { MAX_CLIP_SECONDS } from "../../supabase/functions/_shared/trackingJob";

export const cloudTrackingEnabled = () => import.meta.env.VITE_CLOUD_TRACKING === "true";

export class CloudTrackError extends Error {
  constructor(message: string, readonly code?: string) { super(message); }
}

const MASK_WIDTH = 160; // masks are analysed at this width: plenty for a centroid, cheap to decode
const POLL_MS = 3000;
const MAX_WAIT_MS = 6 * 60 * 1000;

async function call(body: Record<string, unknown>) {
  const { data, error } = await supabase.functions.invoke("track-object", { body });
  if (!error) return data as Record<string, unknown>;
  let detail: { error?: string; code?: string } = {};
  try { detail = await (error as { context?: Response }).context?.json(); } catch { /* keep generic message */ }
  throw new CloudTrackError(detail.error ?? "Cloud tracking is unavailable right now.", detail.code);
}

const sleep = (ms: number, signal: AbortSignal) => new Promise<void>((resolve, reject) => {
  const id = setTimeout(resolve, ms);
  signal.addEventListener("abort", () => { clearTimeout(id); reject(new DOMException("Cancelled", "AbortError")); }, { once: true });
});

export interface CloudTrackOptions {
  /** Where the member tapped: seconds into the clip, and percent of the frame. */
  startTime: number; x: number; y: number;
  signal: AbortSignal;
  onStatus?: (status: "uploading" | "queued" | "tracking" | "reading") => void;
}

export async function cloudTrackObject(file: File, { startTime, x, y, signal, onStatus }: CloudTrackOptions): Promise<TrackPoint[]> {
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) throw new CloudTrackError("Sign in to use cloud tracking.");

  const input = new Input({ source: new BlobSource(file), formats: ALL_FORMATS });
  const track = await input.getPrimaryVideoTrack();
  if (!track) throw new CloudTrackError("No video track found.");
  const duration = await input.computeDuration();
  if (duration > MAX_CLIP_SECONDS) throw new CloudTrackError(`Cloud tracking supports clips up to ${MAX_CLIP_SECONDS} seconds. Trim the clip first.`);
  const stats = await track.computePacketStats(300);
  const fps = Number.isFinite(stats.averagePacketRate) && stats.averagePacketRate > 0 ? Math.min(60, stats.averagePacketRate) : 30;

  const jobId = crypto.randomUUID();
  const ext = file.type === "video/quicktime" ? "mov" : file.type === "video/webm" ? "webm" : "mp4";
  const path = `${auth.user.id}/${jobId}.${ext}`;
  onStatus?.("uploading");
  const up = await supabase.storage.from("tracking-inputs").upload(path, file, { contentType: file.type, upsert: false });
  if (up.error) throw new CloudTrackError("Upload failed. Check your connection and try again.");

  await call({ action: "start", jobId, path, x, y, startTime, duration, width: track.displayWidth, height: track.displayHeight, fps });
  onStatus?.("queued");

  const began = Date.now();
  let outputs: string[] | null = null;
  while (!outputs) {
    await sleep(POLL_MS, signal);
    if (Date.now() - began > MAX_WAIT_MS) throw new CloudTrackError("Tracking is taking longer than expected. Your clip was not used if it did not finish; try again.");
    const s = await call({ action: "status", jobId });
    if (s.status === "failed") throw new CloudTrackError(String(s.error ?? "Tracking failed."));
    if (s.status === "running") onStatus?.("tracking");
    if (s.status === "succeeded") outputs = (s.outputs as string[]) ?? [];
  }

  onStatus?.("reading");
  const res = await fetch(outputs[0], { signal });
  if (!res.ok) throw new CloudTrackError("Could not download the tracking result.");
  const maskInput = new Input({ source: new BlobSource(await res.blob()), formats: ALL_FORMATS });
  const maskTrack = await maskInput.getPrimaryVideoTrack();
  if (!maskTrack) throw new CloudTrackError("The tracking result had no video.");
  const w = MASK_WIDTH, h = Math.max(1, Math.round(MASK_WIDTH * maskTrack.displayHeight / maskTrack.displayWidth));
  const scratch = document.createElement("canvas"); scratch.width = w; scratch.height = h;
  const ctx = scratch.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new CloudTrackError("Canvas unavailable.");
  const frames: MaskFrame[] = [];
  for await (const wrapped of new CanvasSink(maskTrack, { width: w, height: h, fit: "fill" }).canvases()) {
    if (signal.aborted) throw new DOMException("Cancelled", "AbortError");
    ctx.drawImage(wrapped.canvas as CanvasImageSource, 0, 0, w, h);
    const px = ctx.getImageData(0, 0, w, h).data, mask = new Uint8Array(w * h);
    for (let i = 0, p = 0; i < mask.length; i++, p += 4) mask[i] = px[p] > 127 ? 1 : 0; // binary mask: white = object
    frames.push({ t: wrapped.timestamp, mask });
  }

  const result = trackFromMasks(frames, { w, h, init: { x, y } });
  if (!result.ok) {
    const why = { init_miss: "The AI selected a different object than the one you tapped. Tap the object again.", never_visible: "The AI could not find that object in the clip.", no_masks: "The tracking result was empty." }[result.reason];
    throw new CloudTrackError(why);
  }
  return result.points;
}
