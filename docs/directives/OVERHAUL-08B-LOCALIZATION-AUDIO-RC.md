# OVERHAUL-08B: `tr`/`es` Localization Unfreeze, CC0 Audio Assets & Cold-Start Polish

## 0. Pre-Flight & 2-Pane Execution Discipline

* **Branch & Base:** Ensure `feat/overhaul-08a-play-billing` is merged to `main`. Cut a fresh branch **`feat/overhaul-08b-localization-audio-polish`** off `main`.
* **2-Pane Hyprland Loop:** `agy` (Left Pane) writes `docs/ACTIVE-TASK.md` slices and audits diffs; interactive `claude` (Right Pane) executes with `builder-sonnet` / `qa-runner`.
* **Hard Invariants:**
  * **Core Schema Lock:** `0` bytes changed in `packages/core/src/schema.ts`, `packages/core/src/guard/`, `packages/core/src/dna/types.ts`, and `packages/core/src/dna/resolve.ts`.
  * **Reader Bundle Budget:** Initial Reader JS `<= 10.0 KB gz` target (`13.0 KB` hard cap); audio files must be lazy-fetched from `public/audio/` and never inlined into JS bundles.
  * **Zero AI-Generated Audio:** Every bundled audio file must be human-recorded/synthesized CC0-1.0 with verified provenance in `docs/AUDIO-PROVENANCE.json`.

---

## 1. Unfreeze `tr` (Turkish) & `es` (Spanish) Localization Parity (`apps/writer/src/i18n/`)

1. **Translate All Missing Keys:**
   * Audit every `en-*.ts` dictionary against `tr-*.ts` and `es-*.ts` (covering all keys added in `07C-1`, `07C-2`, `07C-2.1`, and `08A` Play Billing).
   * Translate cleanly into natural, idiomatic **Turkish (`tr`)** and **Spanish (`es`)** matching the approachable author vocabulary (`Book Style`, `Story Effects`, `Library Repair`, `Preview from here`, `Studio Unlock`).
   * Prune the 10 retired/commented DNA preset keys from `en-dna-presets.ts`, `tr-dna-presets.ts`, and `es-dna-presets.ts` so all three stay 1:1 with the 12 active DNAs.
2. **Restore Strict TypeScript Parity:**
   * Change all `tr-*.ts` and `es-*.ts` dictionaries back from `Partial<Record<keyof typeof enX, string>>` to strict **`Record<keyof typeof enX, string>`** so missing translations become compile-time errors permanently.
   * Verify `i18n-parity.test.ts` passes with `0` missing or extra keys across `en`, `tr`, and `es`.
3. **Retire Temporary Workspace Rule:**
   * Remove bullet #2 (the temporary `tr`/`es` freeze rule) from `.agents/rules/writer-conventions.md`.

---

## 2. Curated CC0 Audio Assets & Provenance (`apps/reader/public/audio/`, `docs/AUDIO-PROVENANCE.json`)

1. **Bundle Compact CC0 `.ogg` Audio Assets:**
   * Populate `apps/reader/public/audio/` with lightweight, seamlessly looping CC0-1.0 `.ogg` (Opus/Vorbis, mono or low-bitrate stereo, `<= 150 KB` per loop) for the flagship Layer 2 ambient beds (starting with `rain-on-tin`, `barroom-hum`, `quiet-library-rain`, `harbor-wind`, `starship-bridge-hum`) and key Layer 1 stingers (`level-up-chord`, `blade-unsheathe`, `sub-surface-heartbeat`).
   * *Stop-Gate for User Assets:* If the user has not yet dropped CC0 `.ogg` files into `apps/reader/public/audio/`, pause and ask the user to supply/approve the CC0 source files rather than downloading unverified audio automatically.
2. **Wire `docs/AUDIO-PROVENANCE.json` & `scene-atmosphere-assets.ts`:**
   * Compute SHA-256 hashes for every file in `apps/reader/public/audio/` and record `{ id, file, license: "CC0-1.0", sourceUrl, author, sha256, verifiedNonAi: true }` in `docs/AUDIO-PROVENANCE.json`.
   * Ensure `SAMPLE_URLS` in `apps/reader/src/runtime/scene-atmosphere-assets.ts` maps each bundled preset ID to its asset path while keeping procedural WebAudio fallback active for any unbundled preset.
   * Run `pnpm factory:verify` to confirm `verify-audio-provenance.mjs` passes with `0` mismatches.

---

## 3. Cold-Start Performance Pass (`apps/writer/src/`)

* **Current Baseline (Redmi Note 12 `b7458278`):** Post-install cold start `dbOpened = 426–459 ms`, `firstPaint = 540–570 ms` (target: **`firstPaint < 400 ms`**).
* **Targeted Optimizations:**
  1. **Defer Non-Critical Boot Work (`apps/writer/src/app/_layout.tsx`):** Move non-blocking startup tasks (catalog seed stamp verification, external backup mirror checks, billing foreground reconcile, analytics/diagnostics) behind `InteractionManager.runAfterInteractions()` or a `requestAnimationFrame` after first paint.
  2. **SQLite Open & Pragmas (`apps/writer/src/db/sqlite-driver.ts`):** Audit `PRAGMA` statements and initial schema/migration checks on open; avoid redundant synchronous queries before rendering the Library shell.
  3. **Measure Before & After on Redmi Note 12:** Record 3 post-warmup cold launches (`am force-stop dev.kinetic.writer && am start -W -n dev.kinetic.writer/.MainActivity`) and 3 warm launches in `HANDOFF-OVERHAUL-08B.md`.

---

## 4. Sequential Verification & Gen 2 Handoff

Run all gates **strictly sequentially**:

1. `pnpm check` (`tsc` ×3 with strict `tr`/`es` `Record<...>` parity, `eslint . --max-warnings 0`, all Vitest suites).
2. `pnpm factory:critic:static` (`34/34` PASS) & `pnpm factory:verify` (`8/8` Ed25519 + CC0 audio provenance PASS).
3. `pnpm build && node scripts/bundle-report.mjs` (Initial Reader JS `<= 10.0 KB gz`).
4. `node scripts/smoke.mjs` & `pnpm writer:export && node scripts/writer-shots.mjs` (verify `en`, `tr`, and `es` render cleanly with `0` console errors).
5. Universal Android 16 Release APK (`unset SENTRY_* && pnpm android:apk`) + `node scripts/verify-android-artifact.mjs apps/writer/dist/kinetic-writer.apk` + Redmi Note 12 cold/warm `firstPaint` benchmark.
6. Commit `docs/handoffs/HANDOFF-OVERHAUL-08B.md` first, then run `node scripts/debug-visual-atlas.mjs --with-writer` and `pnpm handoff:packet`.