// Cloud object tracking (SAM 2 on Replicate). Two actions:
//   start  - checks the member's clip allowance, spends one clip, starts the model on their private upload.
//   status - reports progress; when finished returns the mask video URL (the browser turns it into a track).
// The tracked clip is deleted from storage as soon as the job finishes. A clip is refunded if the job fails.
// NOT YET RUN against the real Replicate API or under Deno: needs REPLICATE_API_TOKEN and REPLICATE_SAM2_VERSION.
import { createClient } from "npm:@supabase/supabase-js@2";
import { requireUser } from "../_shared/requireUser.ts";
import { trackingAllowance, type TrackingEntitlements, type TrackingSkinTier } from "../_shared/trackingQuota.ts";
import { buildSam2Input, extractOutputUrls, mapReplicateStatus, parseTrackingRequest, pathBelongsToUser } from "../_shared/trackingJob.ts";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json", "Cache-Control": "no-store" } });
const REPLICATE = "https://api.replicate.com/v1/predictions";
const BUCKET = "tracking-inputs";
const SKIN_TIERS: TrackingSkinTier[] = ["free", "starter", "pro", "elite"];

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  if (req.method !== "POST") return json(405, { error: "Method not allowed" });

  const user = await requireUser(req);
  if (!user) return json(401, { error: "Sign in required" });

  const token = Deno.env.get("REPLICATE_API_TOKEN"), version = Deno.env.get("REPLICATE_SAM2_VERSION");
  const url = Deno.env.get("SUPABASE_URL"), key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  // Fail closed: without all four settings nothing is spent and nothing is started.
  if (!token || !version || !url || !key) return json(503, { error: "Cloud tracking is not set up yet." });

  const text = await req.text();
  if (text.length > 2_000) return json(413, { error: "Request too large" });
  let body: unknown;
  try { body = JSON.parse(text); } catch { return json(400, { error: "Invalid JSON" }); }
  const parsed = parseTrackingRequest(body);
  if (!parsed.ok) return json(400, { error: parsed.error });
  const db = createClient(url, key);
  const request = parsed.value;

  try {
    if (request.action === "start") {
      if (!pathBelongsToUser(request.path, user.id)) return json(403, { error: "That file is not yours" });

      // Whole-service daily ceiling, on top of Replicate's own spend cap.
      const dailyCap = Number(Deno.env.get("TRACKING_DAILY_GLOBAL_CAP") ?? 200);
      const since = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
      const { count, error: countError } = await db.from("tracking_jobs").select("job_id", { count: "exact", head: true }).gte("created_at", since);
      if (countError) return json(503, { error: "Cloud tracking is temporarily unavailable." });
      if ((count ?? 0) >= dailyCap) return json(503, { error: "Cloud tracking is at capacity today. Please try again tomorrow." });

      const { data: ent, error: entError } = await db.rpc("tracking_entitlements", { p_user: user.id, p_env: Deno.env.get("PAYMENTS_ENVIRONMENT") ?? "sandbox" });
      if (entError || !ent) return json(503, { error: "Cloud tracking is temporarily unavailable." });
      const skin = SKIN_TIERS.includes(ent.skin_tier) ? ent.skin_tier : "free";
      const entitlements: TrackingEntitlements = { member: ent.member === true, pack: ent.pack === true, skinTier: skin };
      const allowance = trackingAllowance(entitlements);

      const { data: used, error: useError } = await db.rpc("consume_tracking_clip", {
        p_user: user.id, p_job: request.jobId, p_monthly: allowance.monthlyLimit, p_lifetime: allowance.lifetimeLimit,
      });
      if (useError || !used) return json(503, { error: "Cloud tracking is temporarily unavailable." });
      if (used.allowed !== true) return json(402, { error: "You've used all your tracked clips for this month.", code: "TRACKING_QUOTA_EXHAUSTED", usage: used });
      if (used.duplicate === true) return json(200, { jobId: request.jobId, status: "running", duplicate: true });

      const refund = () => db.rpc("refund_tracking_clip", { p_user: user.id, p_job: request.jobId });
      const failJob = async (message: string) => {
        await refund();
        await db.from("tracking_jobs").update({ status: "failed", error: message.slice(0, 300), finished_at: new Date().toISOString() }).eq("job_id", request.jobId);
        await db.storage.from(BUCKET).remove([request.path]).catch(() => undefined);
      };

      const inserted = await db.from("tracking_jobs").insert({ job_id: request.jobId, user_id: user.id, input_path: request.path });
      if (inserted.error) { await refund(); return json(503, { error: "Cloud tracking is temporarily unavailable." }); }

      const signed = await db.storage.from(BUCKET).createSignedUrl(request.path, 15 * 60);
      if (signed.error || !signed.data?.signedUrl) { await failJob("upload not found"); return json(404, { error: "Upload not found. Please try again." }); }

      const res = await fetch(REPLICATE, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ version, input: buildSam2Input(signed.data.signedUrl, request) }),
      });
      if (!res.ok) { console.error("track-object: replicate start failed", res.status); await failJob(`provider ${res.status}`); return json(502, { error: "The tracking service could not start. You were not charged a clip." }); }
      const prediction = await res.json();
      await db.from("tracking_jobs").update({ prediction_id: prediction.id, status: "running" }).eq("job_id", request.jobId);
      return json(200, { jobId: request.jobId, status: "running" });
    }

    // status
    const { data: job, error: jobError } = await db.from("tracking_jobs").select("*").eq("job_id", request.jobId).eq("user_id", user.id).maybeSingle();
    if (jobError) return json(503, { error: "Cloud tracking is temporarily unavailable." });
    if (!job) return json(404, { error: "Job not found" });
    if (job.status === "failed") return json(200, { jobId: job.job_id, status: "failed", error: job.error ?? "Tracking failed" });
    if (!job.prediction_id) return json(200, { jobId: job.job_id, status: "starting" });

    const res = await fetch(`${REPLICATE}/${encodeURIComponent(job.prediction_id)}`, { headers: { Authorization: `Bearer ${token}` } });
    if (!res.ok) return json(502, { error: "Could not check progress. Try again in a moment." });
    const prediction = await res.json();
    const status = mapReplicateStatus(String(prediction.status));
    if (status === "failed") {
      await db.rpc("refund_tracking_clip", { p_user: user.id, p_job: job.job_id });
      await db.from("tracking_jobs").update({ status: "failed", error: String(prediction.error ?? "failed").slice(0, 300), finished_at: new Date().toISOString() }).eq("job_id", job.job_id);
      await db.storage.from(BUCKET).remove([job.input_path]).catch(() => undefined);
      return json(200, { jobId: job.job_id, status: "failed", error: "Tracking could not finish. Your clip was not used." });
    }
    if (status === "succeeded") {
      const outputs = extractOutputUrls(prediction.output);
      if (!outputs.length) {
        await db.rpc("refund_tracking_clip", { p_user: user.id, p_job: job.job_id });
        await db.from("tracking_jobs").update({ status: "failed", error: "no usable output", finished_at: new Date().toISOString() }).eq("job_id", job.job_id);
        await db.storage.from(BUCKET).remove([job.input_path]).catch(() => undefined);
        return json(200, { jobId: job.job_id, status: "failed", error: "Tracking returned nothing usable. Your clip was not used." });
      }
      await db.from("tracking_jobs").update({ status: "succeeded", finished_at: new Date().toISOString() }).eq("job_id", job.job_id);
      await db.storage.from(BUCKET).remove([job.input_path]).catch(() => undefined); // footage is not kept
      return json(200, { jobId: job.job_id, status: "succeeded", outputs });
    }
    return json(200, { jobId: job.job_id, status });
  } catch (e) {
    console.error("track-object error:", e instanceof Error ? e.message : "unknown");
    return json(500, { error: "Something went wrong. Please try again." });
  }
});
