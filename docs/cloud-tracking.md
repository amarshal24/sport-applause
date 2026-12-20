# Cloud object tracking (SAM 2): setup and acceptance test

Status: **built, not yet run against the real service.** Unit and database tests pass; nothing here has been
exercised against Replicate, Supabase Storage or a browser.

## How it works
1. Member taps an object in Motion FX Studio. With `VITE_CLOUD_TRACKING=true` the clip (max 20 s, 50 MB) is uploaded to the
   private `tracking-inputs` bucket under their own folder.
2. `track-object` (edge function) checks the signed-in member, their clip allowance (`tracking_entitlements` +
   `consume_tracking_clip`), a daily whole-service cap, then starts `meta/sam-2-video` with one click at the tapped frame.
3. The browser polls, downloads the black/white mask video, and `maskTrack.ts` converts it to the same `TrackPoint` path
   the renderer already uses. Frames with no object get confidence 0 (effect hidden). A sudden jump to another object is
   flagged and stays untrusted until the original object is back.
4. The uploaded clip is deleted when the job ends. A failed job refunds the clip.

## What the owner must provide (never paste into chat)
- `REPLICATE_API_TOKEN` and a **monthly spend cap** set in the Replicate account.
- `REPLICATE_SAM2_VERSION`: the version id used. `buildSam2Input` matches the schema of
  `ae56b590...` (fields `input_video`, `click_coordinates`, `click_labels`, `click_frames`, `mask_type`, `output_video`,
  `video_fps`). The model has many versions with different fields; check the version's API page before using another.
- Frontend flag: `VITE_CLOUD_TRACKING=true` (add to `.env.example` once the CI/hygiene branch is merged).
- Optional: `TRACKING_DAILY_GLOBAL_CAP` (default 200 jobs / 24 h), `PAYMENTS_ENVIRONMENT` (default `sandbox`).
- A **staging** Supabase project, with migration 0039 applied and the function deployed. Do not test on live.
- Decision: footage is sent to Replicate. It should be named in the privacy policy before launch. The test clips show children.

## Unverified assumptions to check on the first staging run
- The binary mask video really is returned as one URL on `replicate.delivery`, with frames aligned to the source.
- That host allows the browser to download it (CORS). If not, the function must copy it to storage instead.
- Whether SAM 2 here tracks backwards from the tap; only forward is assumed, and frames before the tap are ignored.
- Run time and cost per clip (the model page says about $0.026 per run).

## Acceptance test (must pass before any claim that tracking works)
Run the three real clips (basketball arc, game, drill) on staging with the flag on. Score the returned track against
`scripts/tracking-eval/ground-truth.json` with the same radius rules used for the old tracker (LOCKED within R/2,
on-ball within R). Also check: hidden intervals are marked, no effect is drawn on the wrong player, preview and export
show the same position. Record the results in the pull request.
