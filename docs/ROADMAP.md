# ROADMAP — `imagination-engine` v1.0 Finish Line

This file is the authoritative remaining runway for **`agy` (Orchestrator)** and **interactive `claude` (Worker)** in the 2-pane Hyprland workflow (`docs/ACTIVE-TASK.md` baton).

---

## 0. Non-Negotiable v1.0 Invariants (Apply to Every Milestone)

1. **Core Schema Lock:** `0` bytes changed in `packages/core/src/schema.ts`, `packages/core/src/guard/`, `packages/core/src/dna/types.ts`, and `packages/core/src/dna/resolve.ts`.
2. **Reader Bundle Budget:** Initial Reader JS `<= 10.0 KB gz` target (`13.0 KB` hard cap; current baseline `8.3 KB gz`); `three` / `cannon-es` isolated to `bespoke-3d`; `0` `zod` / `@noble` / `.knpack.json` leaks.
3. **Android 16 (API 36) Compliance:** `targetSdkVersion = 36`, `zipalign -P 16` PASS, and `100%` of bundled `.so` libraries aligned at `0x4000` (16 KB page size).
4. **Strict Sequential Verification:** Never run Gradle/Android builds (`pnpm android:apk`) concurrently with Vitest or Playwright.
5. **Orchestrator Stop-Gate Rule:** **`agy` must NEVER invent product specs, paywall boundaries, or pricing rules.** When a milestone is marked **Needs Directive**, stop, report readiness, and wait for the user to drop the corresponding `.md` directive into `docs/directives/`.

---

## Milestone 1 — `OVERHAUL-07C-2.1` (ACTIVE NOW)

* **Branch:** `feat/overhaul-07c2-dnas-3layer-ux-audio`
* **Directive:** `OVERHAUL-07C-2.1-POLISH.md` (already in workspace)
* **Scope (9 Handset Fixes):**
  1. Toroidal `WRAP` seamless surface tiles (`surface-tiles.ts`, `surface-tiles-draw.ts`) + edge-continuity test.
  2. Editor's Footnote (`margin-note/styles.ts`) pill margins & close-button polish.
  3. Three-class viewport-aware `Pacer` cue queue (`pacing.ts`) with `250 ms` breathing pause & `5000 ms` cap.
  4. `form-records.tsx` / `IconBtn.tsx` `hitSlop` separation + automated 34-blueprint form test.
  5. Live single-WebView `CuePreviewDrawer.tsx` with clean WebGL teardown.
  6. Smart `Preview from here` / `Preview from start` wired to `Pacer.restoreIndex`.
  7. Tappable `20 dp` above-card prose insertion strip (`UnifiedBlocks.tsx`, `BlockStrip.tsx`).
  8. `CatalogSheet.tsx` / `BlueprintCard.tsx` navigation jitter fix (keep Hub mounted + `React.memo`).
  9. Unified bottom toolbar icons (`toolbar-faces.ts`, `FormattingToolbar.tsx`).
* **Exit Gate:**
  * Sequential `pnpm check`, `pnpm build`, `smoke.mjs`, `writer-shots.mjs`, universal `pnpm android:apk` (`SENTRY_*` unset), `verify-android-artifact.mjs`, commit `HANDOFF-OVERHAUL-07C-2.1.md`, fresh `debug-visual-atlas.mjs --with-writer`, and `pnpm handoff:packet`.
  * Physical Redmi Note 12 (`b7458278`) check → **merge `feat/overhaul-07c2-dnas-3layer-ux-audio` into `main`**.

---

## Milestone 2 — `OVERHAUL-08A`: Single-SKU Play Billing (`studio_unlock`)

* **Status:** **STOP-GATE — Needs `docs/directives/OVERHAUL-08A-PLAY-BILLING.md`**
* **Branch (when unlocked):** `feat/overhaul-08a-play-billing` off `main`
* **Locked Technical Constraints (Do Not Deviate):**
  * **Play Billing Library `8.0+` (`9.1.0` recommended):** Billing Library 7 is past Google Play's cutoff. Any React Native / Expo IAP package selected must bundle PBL 8 or 9, preserve `targetSdkVersion = 36`, and keep `100%` 16 KB (`0x4000`) `.so` alignment.
  * **Offline-First Entitlement:** Single one-time non-consumable SKU (`studio_unlock`, `$14.99`), local entitlement caching with zero user accounts required, and clean Google Play purchase/restore flow.
* **Waiting on User/Strategist Spec For:** Exact Free vs. Paid feature boundaries (Story Effects, Book Styles, export formats) and paywall sheet UX copy.

---

## Milestone 3 — `OVERHAUL-08B`: `tr`/`es` Localization, CC0 Audio & Cold-Start Polish

* **Status:** **STOP-GATE — Needs `docs/directives/OVERHAUL-08B-LOCALIZATION-AUDIO-RC.md`**
* **Branch (when unlocked):** `feat/overhaul-08b-localization-audio-polish` off `main`
* **Planned Scope:**
  1. **Unfreeze `tr` & `es` Parity:** Translate all new `07C-1`, `07C-2`, `07C-2.1`, and `08A` English keys in `apps/writer/src/i18n/tr-*.ts` and `es-*.ts`, restore strict `Record<keyof typeof enX, string>` types (replacing `Partial<Record<...>>`), and remove the temporary freeze rule from `.agents/rules/writer-conventions.md`.
  2. **CC0 Audio Assets:** Populate `apps/reader/public/audio/` with curated, non-AI CC0 `.ogg`/`.mp3` ambient beds and stingers, and record verified SHA-256 hashes in `docs/AUDIO-PROVENANCE.json` (`pnpm factory:verify` green).
  3. **Cold-Start Performance Pass:** Profile `dbOpened` (`426–459 ms`) and post-warmup `firstPaint` (`540–570 ms`) on Redmi Note 12 to bring cold/warm startup under the `< 400 ms` target.

---

## Milestone 4 — Play Store v1.0 Release Candidate (RC)

* **Runbook:** `docs/RELEASE-CHECKLIST.md` (already in repo)
* **Scope:**
  1. Offline `prod-2026-01` Ed25519 signing key ceremony and pack re-signing.
  2. Cloudflare R2 pack upload and manifest verification.
  3. Signed universal Android App Bundle (`.aab`) build and `verify-android-artifact.mjs` audit.
  4. Play Console Closed Testing upload, Data Safety declarations, and final 5-minute physical handset smoke check.

---

## Orchestrator Handoff Protocol (Between Milestones)

When `OVERHAUL-07C-2.1` is merged to `main`:
1. Confirm `git status` is clean on `main`.
2. Stop and tell the user: `"Milestone 1 (07C-2.1) is merged to main. Ready for docs/directives/OVERHAUL-08A-PLAY-BILLING.md."`
3. Do **not** scaffold billing packages or guess paywall rules until that directive is present.