// Turns per-frame object masks (from a video segmentation model such as SAM 2) into the TrackPoint path
// the Motion FX renderer already uses. Pure and decoder-independent: the caller supplies one mask per frame.
//
// Honesty rules (the old template tracker failed these): a frame with no object gets c = 0 and the last
// position held, so the renderer hides the effect (it skips c < 0.25) instead of drawing it on the wrong
// thing. A frame whose mask suddenly jumps or floods is flagged low-confidence, because that is what a
// segmentation model does when it latches onto a different player or the background.
import type { TrackPoint } from "./objectTracker";

export interface MaskFrame {
  t: number; // seconds in the source video
  mask: Uint8Array | null; // w*h, non-zero = object; null = frame unavailable
}

export interface MaskTrackOptions {
  w: number;
  h: number;
  /** The point the member tapped, in percent of the frame. */
  init: { x: number; y: number };
  /** Smallest mask (fraction of the frame) that still counts as "the object is visible". */
  minAreaFrac?: number;
}

export type MaskTrackResult =
  | { ok: true; points: TrackPoint[]; visibleFrames: number; lostFrames: number; suspectFrames: number }
  | { ok: false; reason: "init_miss" | "no_masks" | "never_visible" };

interface Stat { present: boolean; area: number; cx: number; cy: number; diameter: number }

function measure(mask: Uint8Array | null, w: number, h: number, minArea: number): Stat {
  if (!mask || mask.length < w * h) return { present: false, area: 0, cx: 0, cy: 0, diameter: 0 };
  let n = 0, sx = 0, sy = 0;
  for (let y = 0, i = 0; y < h; y++) {
    for (let x = 0; x < w; x++, i++) if (mask[i]) { n++; sx += x; sy += y; }
  }
  if (n < minArea) return { present: false, area: n, cx: 0, cy: 0, diameter: 0 };
  return { present: true, area: n, cx: sx / n, cy: sy / n, diameter: 2 * Math.sqrt(n / Math.PI) };
}

const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  return s.length ? s[Math.floor(s.length / 2)] : 0;
};

/** 1 when the area is steady, falling to 0 as it changes by 3x or more in either direction. */
const areaSteadiness = (area: number, reference: number) => {
  if (!reference) return 1;
  const r = Math.max(area / reference, reference / area);
  return Math.max(0, Math.min(1, (3 - r) / 2));
};

export function trackFromMasks(frames: MaskFrame[], { w, h, init, minAreaFrac = 0.0002 }: MaskTrackOptions): MaskTrackResult {
  if (!frames.length) return { ok: false, reason: "no_masks" };
  const minArea = Math.max(4, Math.round(w * h * minAreaFrac));
  const ordered = [...frames].sort((a, b) => a.t - b.t);
  const stats = ordered.map((f) => measure(f.mask, w, h, minArea));
  if (!stats.some((s) => s.present)) return { ok: false, reason: "never_visible" };

  // The first mask must actually sit on the point the member tapped; otherwise the model picked something else.
  const first = ordered.reduce((best, f, i) => (Math.abs(f.t - ordered[0].t) < 1e-9 && stats[i].present ? i : best), -1);
  const start = first >= 0 ? first : stats.findIndex((s) => s.present);
  const ix = (init.x / 100) * w, iy = (init.y / 100) * h;
  const s0 = stats[start];
  const m0 = ordered[start].mask!;
  const tapped = m0[Math.min(h - 1, Math.max(0, Math.round(iy))) * w + Math.min(w - 1, Math.max(0, Math.round(ix)))] !== 0;
  if (!tapped && Math.hypot(s0.cx - ix, s0.cy - iy) > s0.diameter) return { ok: false, reason: "init_miss" };

  const area0 = s0.area;
  const recent: number[] = [];
  const points: TrackPoint[] = [];
  let last = { x: s0.cx, y: s0.cy, s: 1 };
  let prev: Stat | null = null;
  // After an impossible jump every later frame is on the other object until it returns or the object vanishes.
  let diverged: { x: number; y: number } | null = null;
  let visibleFrames = 0, lostFrames = 0, suspectFrames = 0;

  ordered.forEach((f, i) => {
    const st = stats[i];
    if (!st.present) {
      lostFrames++;
      points.push({ t: f.t, x: (last.x / w) * 100, y: (last.y / h) * 100, c: 0, s: last.s });
      diverged = null;
      prev = null; // after a gap the next position is judged against the area history, not a stale point
      return;
    }
    visibleFrames++;
    const ref = recent.length ? median(recent) : area0;
    let c = areaSteadiness(st.area, ref);
    const home = diverged && Math.hypot(st.cx - diverged.x, st.cy - diverged.y) <= 1.5 * st.diameter;
    if (home) diverged = null; // back on the original object
    else if (prev) {
      // More than ~3 object-diameters in one frame step is not physical for this footage: treat as a switch of target.
      const jump = Math.hypot(st.cx - prev.cx, st.cy - prev.cy) / Math.max(prev.diameter, st.diameter, 1);
      if (jump > 3) { c = Math.min(c, 0.1); diverged = { x: last.x, y: last.y }; }
      else if (jump > 1.5) c = Math.min(c, 0.1 + (3 - jump) / 1.5 * 0.5);
    }
    if (diverged) c = Math.min(c, 0.1);
    if (c < 0.25) suspectFrames++;
    else { recent.push(st.area); if (recent.length > 15) recent.shift(); }
    points.push({ t: f.t, x: (st.cx / w) * 100, y: (st.cy / h) * 100, c, s: Math.sqrt(st.area / area0) });
    if (c >= 0.25) last = { x: st.cx, y: st.cy, s: Math.sqrt(st.area / area0) };
    prev = st;
  });

  return { ok: true, points, visibleFrames, lostFrames, suspectFrames };
}
