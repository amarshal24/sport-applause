import { test } from "node:test";
import assert from "node:assert/strict";
import { buildSam2Input, extractOutputUrls, mapReplicateStatus, parseTrackingRequest, pathBelongsToUser } from "../../supabase/functions/_shared/trackingJob";

const U = "11111111-1111-1111-1111-111111111111";
const J = "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1";
const good = { action: "start", jobId: J, path: `${U}/clip.mp4`, x: 50, y: 25, startTime: 1, duration: 10, width: 720, height: 1280, fps: 30 };

test("valid start request parses", () => assert.equal(parseTrackingRequest(good).ok, true));
test("rejects unknown fields, bad ids, too-long clips, picks outside the clip", () => {
  assert.equal(parseTrackingRequest({ ...good, extra: 1 }).ok, false);
  assert.equal(parseTrackingRequest({ ...good, jobId: "nope" }).ok, false);
  assert.equal(parseTrackingRequest({ ...good, duration: 21 }).ok, false);
  assert.equal(parseTrackingRequest({ ...good, startTime: 10 }).ok, false);
  assert.equal(parseTrackingRequest({ ...good, x: 101 }).ok, false);
  assert.equal(parseTrackingRequest({ ...good, fps: 120 }).ok, false);
});
test("status request parses", () => assert.equal(parseTrackingRequest({ action: "status", jobId: J }).ok, true));
test("members can only use files inside their own folder", () => {
  assert.equal(pathBelongsToUser(`${U}/clip.mp4`, U), true);
  assert.equal(pathBelongsToUser(`${U}/a/b.mp4`, U), true);
  for (const bad of [`22222222-2222-2222-2222-222222222222/clip.mp4`, `${U}/../x.mp4`, `/${U}/x.mp4`, `${U}//x.mp4`, `${U}`, `${U}\\x.mp4`, `${U}/`]) assert.equal(pathBelongsToUser(bad, U), false, bad);
});
test("model input uses pixel click coordinates and the frame index of the tap", () => {
  const input = buildSam2Input("https://signed.example/v.mp4", good as never);
  assert.deepEqual(input, { input_video: "https://signed.example/v.mp4", click_coordinates: "[360,320]", click_labels: "1", click_frames: "30", mask_type: "binary", output_video: true, video_fps: 30 });
});
test("replicate status mapping", () => {
  assert.deepEqual(["starting", "processing", "succeeded", "failed", "canceled", "weird"].map(mapReplicateStatus), ["starting", "running", "succeeded", "failed", "failed", "starting"]);
});
test("only https replicate.delivery output URLs are passed to the browser", () => {
  assert.deepEqual(extractOutputUrls("https://replicate.delivery/x/out.mp4"), ["https://replicate.delivery/x/out.mp4"]);
  assert.deepEqual(extractOutputUrls(["https://pbxt.replicate.delivery/a.png", "http://replicate.delivery/b", "https://evil.example/c", 5, "not a url"]), ["https://pbxt.replicate.delivery/a.png"]);
  assert.deepEqual(extractOutputUrls(null), []);
  assert.deepEqual(extractOutputUrls("https://replicate.delivery.evil.example/x"), []);
});
