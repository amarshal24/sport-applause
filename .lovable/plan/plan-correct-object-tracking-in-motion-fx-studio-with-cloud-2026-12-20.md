# Plan: correct object tracking in Motion FX Studio with cloud tracking (SAM 2)

Nothing has been changed, merged, migrated, deployed or published. This plan is based on a read-only review of the public GitHub repository and the current project.

## What I checked

- GitHub `main` and this project are at the same commit, so the two are in sync today.
- The six stacked branches and `fix/password-strength` start from an older point (before the age check, messaging and legal-page work). `chore/ci-and-hygiene` starts even earlier.
- A trial merge of each branch against today's `main` (no files written to the project):
  - The six stacked branches: all app and function code merges cleanly. The only conflicts are the migration bookkeeping files (`drizzle/migrations/meta/_journal.json` and snapshots 0034 to 0039).
  - `main` already uses numbers 0034 to 0039 (access checks, single chat, age check, under-18 messaging). The shifted numbers clash again.
  - `fix/password-strength`: conflicts in four files (`Auth.tsx`, `passwordReset.ts`, `passwordRules.test.ts`, `appAccess.test.ts`).
  - `chore/ci-and-hygiene`: merges cleanly.
- The project has no Replicate secrets and the workspace has no Replicate connection.
- `scripts/tracking-eval/ground-truth.json`, which the acceptance test needs, is not on `feat/cloud-tracking`. It exists only on `fix/exact-frame-tracking`, which is not in your merge list and not in `main`. That branch also holds the preview/export timing fix (`motionRender.ts`, `motionExportExact.ts`). It merges cleanly with both `main` and `feat/cloud-tracking`.
- The current effect renderer already hides an effect when confidence is below 0.25, so "confidence 0 = hidden" fits the existing drawing code.

## 1. Adopting the branches

**Can I adopt them as they are, in order? Mostly yes for the code, no for the migration files.**

How it has to work here:
- I cannot merge GitHub branches from inside this project, and a GitHub push never runs migrations or deploys functions on Lovable Cloud. Two workable routes:
  - Route A (recommended): your engineer rebases the stack on today's `main`, removes the `drizzle/migrations/*` files from the branches, and merges on GitHub. The code syncs in. I then apply each SQL file through the migration tool, in your order, and deploy the functions.
  - Route B: I copy the reviewed files from the branches into the project unchanged and apply the SQL the same way.
- Either way the platform assigns the migration numbers (they will land after 0039). The SQL content stays as written; only the numbering and bookkeeping change.

Per branch:

| Branch | Verdict |
| --- | --- |
| `fix/ai-endpoints-auth` | Needs your decision. It adds per-member daily AI limits, which you declined on this project ("Skip the limit"). The input validation part can go in on its own. |
| `fix/founding100-atomic-cap` | Adopt after a read of the SQL against the live table. |
| `fix/chat-recipient-update-scope` | Adopt, after checking it against the newer single-chat and under-18 messaging rules on `main`. |
| `fix/newsletter-verification` | Adopt; re-test subscribe and unsubscribe. |
| `feat/ai-tracking-quota` | Adopt as written. Allowances stay exactly as approved. |
| `feat/cloud-tracking` | Adopt with the changes listed below. |
| `fix/password-strength` | Skip. `main` already enforces 8+ characters, common-password refusal and leaked-password protection; merging would conflict and duplicate. |
| `chore/ci-and-hygiene` | Engineer merges on GitHub. `.gitignore` and the `.env` files are platform-managed here, so I will not hand-edit those. |
| `fix/exact-frame-tracking` | Add to the list, before `feat/cloud-tracking`. Without it there is no ground truth for the acceptance test and no timing fix. |

Changes I would make to `feat/cloud-tracking`:

1. **Tap check uses the wrong frame.** `trackFromMasks` checks the tapped point against the first frame of the clip, not the frame the member tapped. If the model returns masks before the tap, a correct result is rejected as "different object". Pass the tap time in and check the nearest frame; add a test.
2. **Abandoned jobs.** If the member closes the page mid-job, nothing finishes the job: the clip stays in storage, the row stays "running", and a failed job is never refunded. Add a scheduled sweep that settles old jobs, refunds failures and deletes leftover uploads (including uploads that never started a job).
3. **The on/off switch.** `VITE_CLOUD_TRACKING` is a build-time setting in a file the platform generates, so it cannot be set reliably here. Replace it with a server-side switch the function reports, with three states: off, admins only, everyone. Off stays the default and the on-device tracker stays the fallback.
4. **Live vs test purchases.** The function defaults to `sandbox` when `PAYMENTS_ENVIRONMENT` is missing, so real buyers would get only the free allowance. Make the setting required for paid allowances and document it.
5. **Suspended members** are not checked before a job starts. Add the existing suspension check.
6. **Account deletion.** Add `tracking-inputs` to the storage folders removed on deletion.
7. **Privacy policy.** Name Replicate as a processor of uploaded clips before the switch is turned on for members. Members can be 10 and older, so include this in the lawyer review.
8. Small: use the shared sign-in and CORS helpers already in the project; return the provider's status in the server log when a start fails.

Not changed: prices, allowances, existing entitlements, the on-device tracker, existing tables.

## 2. Secrets

- `REPLICATE_API_TOKEN` and `REPLICATE_SAM2_VERSION` are entered by you in Project Settings → Secrets, or through the secure form I open when you are in the Lovable editor. I never see the values and they are never typed in chat.
- Before adding the token, set a monthly spend limit in the Replicate account.
- Optional, same place: `TRACKING_DAILY_GLOBAL_CAP` (default 200) and `PAYMENTS_ENVIRONMENT`.
- After they are saved I confirm only that each name is set, then deploy `track-object`. Without both required secrets the function refuses and spends nothing (already written that way).
- Alternative: Lovable's Replicate connector. It keeps the token out of project secrets entirely but needs the function rewritten to call through it, so it is not "as is". I recommend plain secrets for now.

## 3. Staging

- A full second backend chosen per Git branch is not available. This project has one backend for preview and live.
- The closest option is a Lovable **draft**. Per Lovable's docs a draft usually gets its own backend with the same structure and example data, though some drafts share the live backend; a banner says which. I would create the draft, confirm it has its own backend before any write, and stop if it does not.
- Limits to know: a draft uses the live secrets (so real Replicate spend), and accepting the draft applies its database changes to live.
- Second safety layer regardless: migration for cloud tracking is additive (two new tables, one new private bucket, new functions; no existing table or row is altered), and the switch stays off, then admins only.

## 4. What I can verify on Replicate

Checked now, without a token:
- The current public schema of `meta/sam-2-video` has the fields the branch sends (`input_video`, `click_coordinates`, `click_labels`, `click_frames`, `mask_type`, `output_video`, `video_fps`) and returns a list of file links; the published example is one `output_video.mp4` on `replicate.delivery`. An older version has no `output_video` field and returns image sequences, so pinning the version matters.
- A published example file on `replicate.delivery` answers with `access-control-allow-origin: *` and `video/mp4`. That suggests browser download works, but it is one old public file, not our own output.

To verify once the token is set (in the draft, with a synthetic clip of a ball on a known path, tapped mid-clip, no real footage):
- Exact output: one file or several, codec, size, frame count and frame rate against the source, including a phone-style variable-frame-rate clip and a rotated clip.
- Browser download from the real output link on usportz.com and the preview. If refused, the function copies the mask into private storage and returns a short-lived link.
- Whether masks exist before the tapped frame (backward tracking), and adjust the path builder to the answer.
- Run time, cost per clip, and how long Replicate keeps input and output.

## Order of work after approval

1. Your decisions (below).
2. Engineer rebases and merges, or I port; `fix/exact-frame-tracking` included.
3. Create a draft, confirm separate backend, apply migrations in order, deploy functions.
4. You add the secrets.
5. Synthetic-clip verification of the four Replicate points; fix what it shows.
6. Acceptance test from `docs/cloud-tracking.md` on the three real clips (you or the engineer supply the clips; they are not in the repository), switch on for admins only. Results recorded.
7. Report to you. Live rollout and publishing only on your explicit approval.

Until step 6 passes I will describe cloud tracking as built but unproven.

## Decisions needed from you

1. Daily AI limits from `fix/ai-endpoints-auth`: keep them out (your earlier choice) or reverse that choice?
2. Route A (engineer rebases and merges) or Route B (I port the files)?
3. May I include `fix/exact-frame-tracking`?
4. OK to send test clips showing children to Replicate during the acceptance test, before the privacy policy update is reviewed?

## Technical details

- Trial merges were done with `git merge-tree` in a scratch clone; conflicts for the stack are limited to `drizzle/migrations/meta/*`.
- New objects from the stack: `ai_usage`, `tracking_usage`, `tracking_jobs`, bucket `tracking-inputs` (private, 50 MB, mp4/mov/webm, own-folder policies), functions `consume_ai_call`, `consume_tracking_clip`, `refund_tracking_clip`, `get_my_tracking_usage`, `tracking_entitlements`; edge function `track-object`; shared `trackingJob.ts`, `trackingQuota.ts`, `aiGuard.ts`, `aiInputRules.ts`.
- `tracking_entitlements` uses price ids that exist in the project today (`fx_pro_monthly`, `fx_pro_pack_onetime`, `skin_starter_onetime`, `skin_pro_onetime`, `skin_elite_onetime`).
- Tests to keep and run: `maskTrack`, `trackingJob`, `trackingQuota`, `aiInputRules`, `publicSubscriptions`, plus a new test for the tap-frame check and the sweep refund rule.
