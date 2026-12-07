# HANDOFF — OVERHAUL-08B (`tr`/`es` Localization Unfreeze, Cold-Start Optimization & Audio Polish)

## Tier 1 — Decision Header

- **Branch / Base:** `feat/overhaul-08b-localization-audio-polish` (base `main` @ `0021457`; code commit `2e61d69`, plus this handoff commit).
- **Verdict:** **Ready for merge** — `tr` (Turkish) and `es` (Spanish) dictionaries are unfrozen at strict 1:1 TypeScript parity (`Record<keyof typeof enX, string>`), native SQLite cold-start eliminates the unused JS FTS index + eager blueprint blob hydration + pre-paint auto-backup, and Reader initial JS dropped from `8.3 KB gz` to **`6.7 KB gz`** via lazy `AudioBus`. Per directive stop-gate, CC0 `.ogg` audio files remain user-supplied (`docs/AUDIO-PROVENANCE.json` at `assets: []`, procedural WebAudio fallback active).
- **Diff Footprint:** 54 files (`+601 / -283` lines); **0 bytes** in locked `packages/core/` contracts.
- **Measured Gates (CachyOS Linux, run strictly sequentially on `2e61d69`):**
  - `pnpm check`: `tsc` ×3 (`0` errors) + `eslint . --max-warnings 0` (`0` warnings) + `vitest run` → **161/161 files, 1,586/1,586 tests** PASS (strict `tr`/`es` parity enforced at compile time & unit test).
  - `pnpm factory:critic:static`: **34/34** blueprints PASS · `pnpm factory:verify`: **8/8** packs + audio provenance PASS.
  - `pnpm build` + `node scripts/bundle-report.mjs`: Initial Reader JS **`6.7 KB gz`** (down from `8.3 KB gz`, target `<= 10.0 KB` / cap `13.0 KB`), `three`/`cannon-es` isolated to `bespoke-3d`, `0` leaks.
  - `NODE_PATH="$HOME/.local/lib/node_modules" node scripts/smoke.mjs`: **42/42** engine×tier leak checks clean, live Calm Mode **runtime 0**, **0** console errors.
  - `pnpm writer:export` + `NODE_PATH="$HOME/.local/lib/node_modules" node scripts/writer-shots.mjs`: phone + tablet suites PASS, **0** console errors.

---

## Tier 2 — Deep Technical Record

### 1. Root Causes & Mechanical Changes

#### Cold-Start Optimization & Root Stability
- **`apps/writer/src/db/memory-store.ts`, `memory-driver.ts`, `sqlite-driver.ts`:**
  - Added `indexFts` constructor flag (`false` for native SQLite mirror) so native Android no longer tokenizes & indexes every chapter into the unused JS `MemorySearchIndex` on boot or on every save (native search runs on SQLite FTS5).
  - Parallelized boot hydration via `Promise.all` and skipped `gimmickBlueprints` on boot (native catalog queries hit SQLite directly; `exportTables()` fetches `gimmick_blueprints` on demand for backups).
  - Fixed `putGimmicks` / `deleteGimmickPack` to validate FKs first, commit SQLite first, then update `this.mirror`.
  - Cleared cached `opening = null` on DB open failure so transient errors are retryable.
- **`apps/writer/src/store/context.tsx`:** Deferred `onOpened(r)` (`syncHapticsPref`, `maybeAutoBackup`, `purgeExpiredTrash`) behind `runAfterInteractions` and added a retryable DB-open error fallback UI.
- **`apps/writer/src/security/useLockConfig.ts` & `LockGate.tsx`:** Equality-guarded `setConfig` (`JSON.stringify`) to eliminate root `LockGate` re-renders on every chapter autosave, and fixed `ItemLockGate`'s brief locked-content flash (`if (locked === null || (locked && config === undefined)) return null;`).

#### Reader Audio, Crossfades & Lazy `AudioBus`
- **`apps/reader/src/runtime/lazy-audio-bus.ts`, `app.ts`, `views/reading.ts`, `preview/view.ts`, `views/settings.ts`:**
  - Lazy-proxied `createAudioBus()` (`1.5 KB gz`), preloading it before curtain / preview / settings interactions so `AudioContext` still unlocks synchronously inside user gestures while Initial Reader JS drops from `8.3 KB gz` → **`6.7 KB gz`**.
- **`apps/reader/src/curtain.ts` & `views/reading.ts`:**
  - Called `setPrefs({ sound })` **before** `onChoose(sound)` so re-enabling sound from a previously muted state unlocks `AudioContext` inside the tap gesture.
  - Seeded `v.audio.setCalm(calm || tier === 'reduced')` right after `seedTier()` and bypassed the curtain when `calm` is active.
- **`packages/engines/src/audio-bed/scenes.ts`, `shared/atmosphere-presets.ts`, `apps/reader/src/runtime/scene-atmosphere.ts`:**
  - Added distinct synth recipes `'library-rain'` and `'dungeon-seep'` so all 7 audio presets are distinct.
  - Fixed `ocean-surf` gain inversion (`halfSwell = swell * 0.5`, keeping gain within `[1 - swell, 1]`).
  - Lengthened procedural noise buffers to `4 s` with `100 ms` linear crossfade loop wraps.
  - Accepted `atTime` in `BuiltBed.stop(atTime)` using WebAudio `src.onended` cleanup (zero `setTimeout` in engines) and wired `atTime` through `scene-atmosphere.ts` for click-free crossfades.
- **`packages/engines/src/audio-stinger/synth.ts`, `index.ts`, `apps/reader/src/runtime-context.ts`:**
  - Clamped `env()` peak (`Math.max(0.0001, peak * gain)`) preventing `RangeError` at `gain === 0`, sharpened percussive attack (`2 ms`), applied `pitchShift` to `hiss()`, cached one white-noise buffer per context, kept visual `.is-pulse` active when muted, added tap-to-replay, and auto-evicted `oneshot` `GainNode` graphs (with timer cancellation inside `closeGraphs()`) + ambient bed ducking (`duck(0.35, 0.7)`).

#### Strict `tr` / `es` Localization Unfreeze & Copy Cleanup
- Pruned the 10 retired DNA preset keys (`en/tr/es-dna-presets.ts`, `en/tr/es-dna.ts`), 8 dead `WorkspaceMode` keys (`en/tr/es-content.ts`, `en/tr/es-screens.ts`), duplicate `catalog.genre.sci-fi`, and redundant `settings.languageSub`.
- Wired hardcoded strings in `LockGate.tsx` and `ui/Sheet.tsx` into `useI18n()`, updated Help copy (`+ Insert`, v1.0 What's New in `tr`/`es`), and unified `Book` / `Part` / `Haptics & Feedback` / `Library Repair` terminology.
- Created `tr-billing.ts` & `es-billing.ts`, translated all 57 missing keys per locale, flipped every `tr-*` / `es-*` dictionary and `strings-tr.ts` / `strings-es.ts` / `i18n.ts` back to strict `Record<..., string>`, tightened `i18n-parity.test.ts` to fail on any missing/extra key, and retired the temporary freeze rule in `.claude/rules/writer-conventions.md` (linked from `.agents/rules/writer-conventions.md`).

### 2. Verification Boundary (Mandatory)

- **Proven (measured on `2e61d69`):** `pnpm check` (161/161 files, 1,586/1,586 tests, strict `tr`/`es` `Record` parity, 0 TS/ESLint issues); `factory:critic:static` (34/34); `factory:verify` (8/8 + audio provenance); `pnpm build` + `bundle-report.mjs` (**6.7 KB gz** initial Reader JS); `smoke.mjs` (42/42 clean, live Calm runtime 0, 0 console errors); `writer:export` + `writer-shots.mjs` (phone + tablet PASS, 0 console errors); `packages/core` schema lock `0` bytes.
- **Deferred / Untested:**
  - User-supplied CC0-1.0 `.ogg` audio asset drops into `apps/reader/public/audio/` + SHA-256 provenance entries (per directive stop-gate — procedural WebAudio fallback stays active).
  - Physical Redmi Note 12 (`b7458278`) cold-start `firstPaint` timing benchmark & universal APK (deferred until after post-roadmap Polish Batches / `OVERHAUL-09`).
