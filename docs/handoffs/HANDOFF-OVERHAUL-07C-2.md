# HANDOFF — OVERHAUL-07C-2 (12 DNAs, 3-Layer Split, CC0 AudioBus, First-Time Writer UX & Two-Tier CueSheet)

## Tier 1 — Decision Header
- **Branch / Base:** `feat/overhaul-07c2-dnas-3layer-ux-audio` (base `main` @ `3bb6043`; Task A @ `f1144fc`, Checkpoint @ `3984532`, Task B @ `HEAD`).
- **Verdict:** **Ready for review**.
- **Diff Footprint (vs `main`):** ~86 files changed (`+2,100 / -900` lines across Task A + Task B). Locked `packages/core` schema contracts (`schema.ts`, `guard/`, `dna/types.ts`, `dna/resolve.ts`): **0 bytes diff**.
- **Measured Gates:**
  - `pnpm check`: `tsc` ×3 PASS · `eslint . --max-warnings 0` PASS (`0` warnings) · `vitest run` **152/152 files / 1,466/1,466 tests** PASS.
  - `pnpm factory:critic:static`: **34/34** blueprints in 8 packs PASS · `pnpm factory:verify`: **8/8** Ed25519 + audio provenance PASS.
  - `pnpm build` + `bundle-report.mjs`: Initial Reader JS **`8.3 KB gz`** (`<= 10.0 KB` target / `13.0 KB` cap); `three`/`cannon-es` isolated to `bespoke-3d`; `0` `zod`/`@noble`/`.knpack.json` leaks.
  - `node scripts/smoke.mjs`: **42/42** engine×tier leak checks clean, Layer 2 scene atmosphere active (`rain-on-tin`, `0` inline `audio-bed` cards), `0` overflow, `0` console errors.
  - `pnpm writer:export` + `node scripts/writer-shots.mjs`: phone + tablet PASS, `0` console/page errors.
  - Universal Android 16 Release APK (`pnpm android:apk`, `SENTRY_*` unset): `119.2 MB` (`arm64-v8a` + `armeabi-v7a`), `62/62` `.so` at `0x4000` (16 KB), `assets/reader/index.html` + 55 lazy JS chunks (`RESULT: PASS`).
- **Artifacts:** `handoff-out/` (Gen 2 packet with fresh `report.json` + near-square atlas JPGs) and `debug-audit/`.

---

## Tier 2 — Deep Technical Record

### 1. Mechanical Changes & Root Causes

#### Task A (Commits `f1144fc`, `3984532` — summarized from `CHECKPOINT-07C-2A.md`)
- Trimmed 22 → **12** calibrated Visual DNAs (`4` Core, `4` Genre, `4` Grounded) with decoupled `ground` / `accent` / `felt` tokens and WCAG `4.5:1` / APCA `Lc >= 60` compliance.
- Split 100 → **34** Layer 1 inline objects across 8 re-signed Ed25519 packs + **18** Layer 2 Scene Atmosphere presets (`7` audio, `6` particle, `5` lighting) wired into `apps/reader/src/runtime/scene-atmosphere.ts` and `apps/reader/src/views/reading.ts`.
- Extended `AudioBus` for lazy-fetched CC0 `.ogg`/`.mp3` decode/loop/crossfade with automatic procedural WebAudio fallback, plus `docs/AUDIO-PROVENANCE.json` and `scripts/verify-audio-provenance.mjs`.

#### Task B (This Commit)
1. **`07C-1.1` Polish Leftovers:**
   - `apps/writer/src/editor/BlockStrip.tsx`: Added `flexShrink: 0`, `paddingHorizontal: 12` on `styles.cycle`, and `paddingRight: 2` on `styles.cycleLabel` so Android font overhang no longer clips `"Whisper"` → `"Whispe"`.
   - `apps/writer/src/app/help.tsx`, `apps/writer/src/i18n/en-core.ts`, `apps/writer/src/i18n/en-help.ts`: Removed duplicate `help-open-doctor` row (Library Repair now lives solely under `Settings → Diagnostics`), updated `help.legal` to `'Legal'`, and rewrote `help.body.new.1`–`4` in concrete v1.0 copy.
   - `apps/reader/src/sandbox/sheet-pack.ts`: Kept `mount()` and non-3D `trigger()` parallel while sequencing `bespoke-3d` triggers so `dice-throw-3d` and `brass-lighter-3d` never contend for the single WebGL stage in SwiftShader.
2. **First-Time Writer UX Streamlining:**
   - `apps/writer/src/editor/EditorChrome.tsx`, `apps/writer/src/editor/WordPill.tsx`: Replaced unlabeled play icon with a labeled **`Preview`** pill (`testID="preview-button"`), sized Undo/Redo to `box={38}` (48 dp `hitSlop`) for clean 390 dp fit, and added `numberOfLines={1}` / `flexShrink: 1` on `WordPill`.
   - `apps/writer/src/i18n/en-{core,content,dna,editor,gimmicks,picker}.ts`: Updated English author labels (`Book Style`, `Story Effects`, `Library Repair`) while preserving all internal code/schema/testID identifiers; relaxed `es`/`tr` editor & gimmicks dictionary types to `Partial<Record<...>>` so `tr`/`es` stay frozen on English fallback until `08B`.
   - `apps/writer/src/notes/NotesWorkspace.tsx`, `apps/writer/src/editor/UnifiedBlocks.tsx`, `apps/writer/src/editor/ProseRun.tsx`: Hid `BookScopeChip` and `KindFilter` when total notes `=== 0` and no filter is active; updated `notes.empty.body` and added `editor.emptyChapterHint` for brand-new empty chapters (covering both 0-block and single-empty-prose-block chapters).
   - `apps/writer/src/gimmicks/StartHereShelf.tsx`, `apps/writer/src/gimmicks/CatalogHub.tsx`, `apps/writer/src/gimmicks/catalog-nav.ts`: Added the `"Start Here"` (6 essentials: `cyberbrain-link`, `police-dossier`, `system-notification`, `dice-throw-3d`, `wax-seal-letter`, `editors-footnote`) horizontal shelf at the top of `CatalogHub`.
3. **Layer 2 Scene Atmosphere Picker & Two-Tier `CueSheet` / `BlueprintForm`:**
   - `apps/writer/src/gimmicks/atmosphere-presets.ts`, `apps/writer/src/editor/AtmosphereControls.tsx`, `apps/writer/src/editor/SceneBreakEditor.tsx`, `apps/writer/src/editor/OutlineSheet.tsx`, `apps/writer/src/editor/EditorSheets.tsx`: Added pure `patchAtmosphere` / `atmosphereSummary` helpers and reusable `Sound` / `Particles` / `Lighting` preset chips on both `SceneBreakEditor` (with collapsed mood summary) and chapter-opening `OutlineSheet`.
   - `apps/writer/src/gimmicks/form-tiers.ts`, `apps/writer/src/gimmicks/BlueprintForm.tsx`, `apps/writer/src/gimmicks/CueSheet.tsx`, `apps/writer/src/gimmicks/CuePreviewDrawer.tsx`: Partitioned blueprint fields into open **`Content`** and collapsed **`Style & Behavior`** accordion (auto-expanding on style validation errors, hosting the `Beat Stop` toggle), kept `form.invalid` immediately visible, and added a direct **`Preview effect`** action opening `CuePreviewDrawer`.
4. **Stale Script & Atlas Updates:**
   - `scripts/debug-visual-atlas.mjs`: Dynamic DNA/blueprint counts & filenames (`01-master-all-12-dnas`, `02-master-all-34-blueprints`), stale canvas cleanup, and `'Book Style Studio'` label.
   - `scripts/writer-shots-dir06.mjs`, `scripts/writer-shots-dir06a.mjs`, `scripts/writer-shots-flow.mjs`: Verified Library Repair via Settings (`open-doctor`) and absent `help-open-doctor` on Help; updated `dir06a` for Material 3 tap-only root tabs (`RootTabsPager`); updated `flowPass` for the new empty-chapter placeholder hint.

### 2. Contracts & Surface Deltas
- **Locked `packages/core`:** 0 bytes changed on `schema.ts`, `guard/`, `dna/types.ts`, `dna/resolve.ts`.
- **SQLite / Storage:** Zero schema migrations (`ChapterDocument.atmosphere` and `SceneBreakBlock.atmosphere` already persisted via `node-mapping.ts`).
- **New English i18n keys (English fallback for `tr`/`es`):** `editor.emptyChapterHint`, `picker.startHere`, `cue.preview`, `form.tier.content`, `form.tier.style`.

### 3. Deviations & Trade-offs
- `WHATS_NEW_KEYS` (`help.body.new.1`–`4`) live in `apps/writer/src/i18n/en-help.ts` (not `en-content.ts` as noted in the directive text), so edits were applied to `en-help.ts`.
- `es-editor.ts`, `tr-editor.ts`, `es-gimmicks.ts`, and `tr-gimmicks.ts` were relaxed from `Record<...>` to `Partial<Record<...>>` (matching `es-content.ts`) so newly added English keys fall back cleanly without introducing untranslated stubs before `08B`.
- `scripts/writer-shots-dir06a.mjs` was updated to assert Material 3 tap-only root tabs (matching the existing `RootTabsPager` implementation).

### 4. Verification Boundary (Mandatory)
- **Proven (Measured):**
  - `git diff main -- packages/core/src/schema.ts packages/core/src/guard packages/core/src/dna/types.ts packages/core/src/dna/resolve.ts`: **0 bytes**.
  - `pnpm check`: `tsc` ×3 PASS, `eslint . --max-warnings 0` PASS (`0` warnings), `vitest run` **152/152 files / 1,466/1,466 tests** PASS (including new `atmosphere-controls.test.ts` and `form-tiers.test.ts`).
  - `pnpm factory:critic:static` (`34/34` PASS) & `pnpm factory:verify` (`8/8` Ed25519 + audio provenance PASS).
  - `pnpm build` + `node scripts/bundle-report.mjs`: Initial Reader JS **`8.3 KB gz`**, `scene-atmosphere` `3.2 KB gz`, `three`/`cannon-es` isolated to `bespoke-3d`, `0` forbidden leaks.
  - `node scripts/smoke.mjs`: **42/42** engine×tier leak checks clean, Layer 2 atmosphere active (`rain-on-tin`), `0` overflow, `0` console errors.
  - `pnpm writer:export` + `node scripts/writer-shots.mjs`: phone + tablet suites PASS, `0` console/page errors.
  - `pnpm android:apk` (`SENTRY_*` unset) + `node scripts/verify-android-artifact.mjs apps/writer/dist/kinetic-writer.apk`: `RESULT: PASS` (`62/62` `.so` at `0x4000`, `assets/reader/index.html` + 55 JS chunks, `119.2 MB` universal APK).
  - Physical handset install & cold launch on Redmi Note 12 (`b7458278`): `adb install -r` Success, `0` crashes/ANRs, `LaunchState: COLD` `TotalTime: 465ms / 423ms`, `[Boot] dbOpened=459ms / 426ms`, `[Boot] firstPaint=570ms / 540ms`.
  - `node scripts/debug-visual-atlas.mjs --with-writer` + `pnpm handoff:packet` executed on the final `HEAD` commit (results recorded in `handoff-out/report.json`).
- **Inferred / Static Only:**
  - `tr` / `es` runtime rendering for the 5 newly added keys relies on `i18n.ts` English fallback (covered by `i18n-parity.test.ts`).
- **Untested / Needs Physical Handset Manual Visual Check:**
  - Interactive manual UI walkthrough on Redmi Note 12 (`b7458278`): visually verifying `"Whisper"` unclipped on native Android font metrics, tapping the labeled `Preview` pill, testing Scene Break atmosphere chips + live 3D dice + Layer 2 audio/particles in native Android WebView, and checking warm-start latency after ART profile compilation.

### 5. Visual & UX Self-Critique
- Cold-start `firstPaint` on Redmi Note 12 (`540–570 ms` immediately after `adb install -r` + `am force-stop`) is above the `< 400 ms` target on the very first post-install cold launches (dominated by `dbOpened=426–459ms` before ART profile warmup); warm launches and post-warmup cold starts should be re-measured in the next performance pass.
- In `CueSheet`, `"Preview effect"` opens the DNA-tinted `CuePreviewDrawer` silhouette; a future enhancement could offer an optional live sandbox WebView preview if desired without regressing sheet open latency.

### 6. Leftover Debt & Follow-ups
- `08A` / `08B`: Dedicated `tr`/`es` localization pass and single-SKU Play Billing.
- Populate `apps/reader/public/audio/` with curated CC0 `.ogg`/`.mp3` beds/stingers and SHA-256 entries in `docs/AUDIO-PROVENANCE.json`.
