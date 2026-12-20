import { test } from "node:test";
import assert from "node:assert/strict";
import { trackFromMasks, type MaskFrame } from "./maskTrack";

const W = 100, H = 100;
function disc(cx: number, cy: number, r: number, into?: Uint8Array) {
  const m = into ?? new Uint8Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if ((x - cx) ** 2 + (y - cy) ** 2 <= r * r) m[y * W + x] = 1;
  return m;
}
const FPS = 24;
const path = (n: number, f: (i: number) => [number, number, number] | null): MaskFrame[] =>
  Array.from({ length: n }, (_, i) => { const p = f(i); return { t: i / FPS, mask: p ? disc(p[0], p[1], p[2]) : new Uint8Array(W * H) }; });

test("follows a steadily moving object with high confidence and percent coordinates", () => {
  const r = trackFromMasks(path(20, (i) => [20 + i * 2, 50, 6]), { w: W, h: H, init: { x: 20, y: 50 } });
  assert.ok(r.ok);
  if (!r.ok) return;
  assert.equal(r.points.length, 20);
  assert.ok(Math.abs(r.points[10].x - 40) < 0.6 && Math.abs(r.points[10].y - 50) < 0.6);
  assert.ok(r.points.every((p) => (p.c ?? 0) > 0.9));
  assert.equal(r.lostFrames, 0);
});

test("object leaves view: confidence is 0 in the gap, position held, and it re-locks afterwards", () => {
  const r = trackFromMasks(path(30, (i) => (i >= 10 && i < 18 ? null : [30 + i, 50, 6])), { w: W, h: H, init: { x: 30, y: 50 } });
  assert.ok(r.ok);
  if (!r.ok) return;
  for (let i = 10; i < 18; i++) assert.equal(r.points[i].c, 0);
  assert.ok(Math.abs(r.points[12].x - r.points[9].x) < 1e-9, "position is held, not invented");
  assert.ok((r.points[18].c ?? 0) > 0.9, "reacquires cleanly after a gap");
  assert.equal(r.lostFrames, 8);
});

test("target switch (teleport to another object) is flagged, not trusted", () => {
  const r = trackFromMasks(path(20, (i) => (i < 10 ? [20 + i, 50, 6] : [80, 20, 6])), { w: W, h: H, init: { x: 20, y: 50 } });
  assert.ok(r.ok);
  if (!r.ok) return;
  assert.ok((r.points[10].c ?? 1) < 0.25);
  assert.ok(r.suspectFrames >= 1);
});

test("after a target switch the track stays untrusted until the object is back", () => {
  const r = trackFromMasks(path(24, (i) => (i < 8 ? [20 + i, 50, 6] : i < 16 ? [80, 20, 6] : [28, 50, 6])), { w: W, h: H, init: { x: 20, y: 50 } });
  assert.ok(r.ok);
  if (!r.ok) return;
  for (let i = 8; i < 16; i++) assert.ok((r.points[i].c ?? 1) < 0.25, `frame ${i} must stay untrusted`);
  assert.ok((r.points[16].c ?? 0) > 0.5, "trusted again once back on the original object");
});

test("mask that floods the background is low confidence", () => {
  const frames = path(15, (i) => [30 + i, 50, 5]);
  frames[8].mask = disc(40, 50, 40);
  const r = trackFromMasks(frames, { w: W, h: H, init: { x: 30, y: 50 } });
  assert.ok(r.ok);
  if (!r.ok) return;
  assert.ok((r.points[8].c ?? 1) < 0.25);
  assert.ok((r.points[9].c ?? 0) > 0.5, "recovers once the mask is sane again");
});

test("size follows the object as it approaches", () => {
  const r = trackFromMasks(path(10, (i) => [50, 50, 5 + i]), { w: W, h: H, init: { x: 50, y: 50 } });
  assert.ok(r.ok);
  if (!r.ok) return;
  assert.ok(Math.abs((r.points[0].s ?? 0) - 1) < 1e-9);
  assert.ok((r.points[9].s ?? 0) > 2.2);
});

test("rejects a first mask that is not where the member tapped", () => {
  const r = trackFromMasks(path(5, () => [80, 80, 6]), { w: W, h: H, init: { x: 10, y: 10 } });
  assert.deepEqual(r, { ok: false, reason: "init_miss" });
});

test("empty or never-visible input fails clearly", () => {
  assert.deepEqual(trackFromMasks([], { w: W, h: H, init: { x: 1, y: 1 } }), { ok: false, reason: "no_masks" });
  assert.deepEqual(trackFromMasks(path(5, () => null), { w: W, h: H, init: { x: 1, y: 1 } }), { ok: false, reason: "never_visible" });
});

test("unsorted frames are ordered by time", () => {
  const f = path(6, (i) => [20 + i, 50, 6]).reverse();
  const r = trackFromMasks(f, { w: W, h: H, init: { x: 20, y: 50 } });
  assert.ok(r.ok);
  if (!r.ok) return;
  assert.deepEqual(r.points.map((p) => p.t), [...r.points.map((p) => p.t)].sort((a, b) => a - b));
});
