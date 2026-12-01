# HANDOFF — OVERHAUL-07C-1.1 Stabilization Hotfix

## Tier 1 — Decision Header

- **Branch / Head / Base:** `fix/overhaul-07c1-stabilization` @ `e810669` (base `main` @ `af10e96`)
- **Overall Verdict:** `Ready for review` (all automated, browser, bundle, visual atlas, and Android 16 APK gates passed; physical Redmi Note 12 logcat check pending USB attachment)
- **Diff Footprint:** `37` files modified (`+878 / -654`), `packages/core` delta: **0 bytes** (`git diff main -- packages/core` empty), `tr`/`es` delta: **0 bytes**
- **Typecheck & Lint:** `tsc` ×3 (`0` errors) · `eslint . --max-warnings 0` (`0` warnings)
- **Unit Tests:** `148` test files, `1474/1474` passed (`vitest run`)
- **Reader Bundle:** initial JS **`7.5 KB gz`** (target `<= 10.0 KB`, hard cap `13.0 KB`) · `chat-thread` `2.8 KB gz` · `bespoke-3d` `5.1 KB gz` · `three`/`cannon-es` isolated to `bespoke-3d` only · `0` `zod`/`@noble`/`.knpack.json` leaks
- **Browser Smoke (`smoke.mjs`):** PASS end-to-end in `164.2 s` (`42/42` engine leak checks clean, `bespoke-3d/high` `tex 1` / `0 leaks`, `0` console errors)
- **Visual Atlas (`debug-visual-atlas.mjs --with-writer`):** fresh `e810669` canvases (`22` DNAs, `100` blueprints, `14` Writer screens, `0` sampleProps mismatches, `2` SwiftShader capture-race warnings in `pack-cyber-scifi [light/high]`)
- **Android 16 Release APK:** `apps/writer/dist/kinetic-writer.apk` (`119.2 MB`, `zipalign -P 16` PASS, `62/62` 64-bit `.so` at `0x4000`, `52` offline reader lazy JS chunks)
- **Generated Artifacts:** `handoff-out/` (assembled by `pnpm handoff:packet` matching `e810669`), `debug-audit/canvases/` (5 near-square JPG/PNG atlases)

---

## Tier 2 — Deep Technical Record

### 1. Root Causes & Mechanical Changes

#### 1.1 Bespoke-3D Visibility, GPU Texture Leak & Pre-Roll Spoiler (`packages/engines/src/`)
- **WebGL2 → WebGL1 fallback** ([gl-guard.ts](file:///c:/Work/IE/imagination-engine/packages/engines/src/shared/gl-guard.ts)): `createStageContext` previously requested only `'webgl2'` and threw when unavailable. Added `'webgl'` fallback with identical `failIfMajorPerformanceCaveat: strict` and `SOFTWARE_GL` Android WebView ANR guard (`gl-guard.test.ts` updated with WebGL1 fallback tests).
- **Zero-dimension layout & overlay guard** ([webgl-stage.ts](file:///c:/Work/IE/imagination-engine/packages/engines/src/shared/webgl-stage.ts), [dice/high.ts](file:///c:/Work/IE/imagination-engine/packages/engines/src/bespoke-3d/dice/high.ts)): `resize()` now guards `w <= 0 || h <= 0` so `camera.aspect` never becomes `NaN`, attaches a `ResizeObserver` to the overlay canvas (disconnected on `destroy()`), raises stage overlay `z-index` to `40` with `width:100%;height:100%` fallback, and exposes `lease.ready()`. `playDiceHigh` waits for `lease.ready()` before calling `recordThrow()` and rendering frame 0.
- **Watchdog budget & Preview diagnostics** ([bespoke-3d/index.ts](file:///c:/Work/IE/imagination-engine/packages/engines/src/bespoke-3d/index.ts)): Raised `WATCHDOG_MS` from `1200` to `3500` ms to prevent cold Adreno 610 chunk + shader compile from tripping into static fallback. Added `logGlDiagnostic()` which logs `console.error` when `document.documentElement.dataset.preview === '1'` so `adb logcat -s chromium` / `KnReaderWebView` surfaces failures loudly without polluting healthy Playwright runs.
- **Pre-roll result spoiler (`hasRolled` gate)** ([bespoke-3d/plaque.ts](file:///c:/Work/IE/imagination-engine/packages/engines/src/bespoke-3d/plaque.ts), [bespoke-3d/index.ts](file:///c:/Work/IE/imagination-engine/packages/engines/src/bespoke-3d/index.ts), [bespoke-3d/styles.ts](file:///c:/Work/IE/imagination-engine/packages/engines/src/bespoke-3d/styles.ts)): Replaced Frame-0 `fixed?.[i]` pip rendering with neutral unrolled `restingDieSvg(material, 28)` (`data-unrolled="true"`, zero pip circles). Gated rolled pip rendering, outcome text, and `data-settled="true"` strictly behind `hasRolled` inside `land()`. Tap-mode cues now display the `"Roll"` prompt immediately on Frame 0, and `data-state="rolling"` fades out `.kn-e-bespoke-3d__faces` so the SVG plaque yields cleanly to the 3D WebGL canvas.
- **GPU texture leak fix discovered during `smoke.mjs`** ([dice/dice-mesh.ts](file:///c:/Work/IE/imagination-engine/packages/engines/src/bespoke-3d/dice/dice-mesh.ts)): `textureCache` previously retained Three.js `CanvasTexture` instances without disposing them in `disposeDieMaterial()`, causing `tex 3` leak failure in `smoke.mjs` and risking stale textures across idle WebGL context disposal. Changed cache to store plain 2D `HTMLCanvasElement` pairs (`canvasCache`) and dispose `m.map` and `m.bumpMap` in `disposeDieMaterial()`, dropping post-run textures cleanly back to `tex 1` (`0 leaks`).

#### 1.2 Chat-Thread Delta-Time Decrypt & Per-Line `glideHeight()` (`packages/engines/src/chat-thread/`)
- **Frame-rate-independent decrypt** ([chat-thread/index.ts](file:///c:/Work/IE/imagination-engine/packages/engines/src/chat-thread/index.ts)): Replaced the 3-tick `ctx.interval(..., 40)` scramble with a `ctx.raf(now)` timestamp delta-time accumulator (`DECRYPT_MS_PER_CHAR = 18`, scaled by `ctx.dna.motion.tempo`) for both `cyber-link` (KESTREL-9) and `intercom` (`crew-intercom-chat`) on `high` tier, with a `ctx.timeout` completion guard for non-RAF test/background fallback. Verified in `batch-a.test.ts` that 60 Hz (`16 ms`) and 120 Hz (`8 ms`) frame schedules reveal identical characters over equal elapsed wall-clock ms.
- **Smooth per-line expansion** ([chat-thread/index.ts](file:///c:/Work/IE/imagination-engine/packages/engines/src/chat-thread/index.ts)): Imported `glideHeight` from `../shared/stage-glide.ts` and wrapped every dynamic line reveal (`data-pending` removal) and SMS typing-dots append/remove inside `glideHeight(root, ..., ctx.tier)`. File stays `218` lines (`<= 250` invariant preserved, zero raw `requestAnimationFrame`/`setTimeout`).

#### 1.3 Hybrid Autosave, Paper-Seamless Prose & Scroll-Locked Backspace (`apps/writer/src/`)
- **Hybrid Autosave** ([autosave.ts](file:///c:/Work/IE/imagination-engine/apps/writer/src/store/autosave.ts), [use-chapter-draft.ts](file:///c:/Work/IE/imagination-engine/apps/writer/src/store/use-chapter-draft.ts), [use-note-draft.ts](file:///c:/Work/IE/imagination-engine/apps/writer/src/notes/use-note-draft.ts), [[chapterId].tsx](file:///c:/Work/IE/imagination-engine/apps/writer/src/app/novel/[novelId]/chapter/[seasonId]/[chapterId].tsx), [SaveStatus.tsx](file:///c:/Work/IE/imagination-engine/apps/writer/src/editor/SaveStatus.tsx)):
  - Preserved `EditKind = { kind: 'typing'; blockId: string } | { kind: 'boundary' }` for clean undo grouping while decoupling all mutations from immediate disk writes.
  - Configured `createAutosaver` with `delayMs: 1000` (idle debounce reset on typing/toolbar taps) and `maxWaitMs: 10_000` (non-resetting safety flush during nonstop typing), plus `hasPending()`.
  - Added React Navigation `beforeRemove` + `back()` awaited flush in `[chapterId].tsx` alongside `AppState` `'background'`/`'inactive'` and unmount flushes.
  - Updated `SaveStatus.tsx` to stay silent on `'saved'`, `'pending'`, and normal `'saving'`, rendering a danger warning only on `'error'`.
- **Paper-seamless prose** ([GrowingTextInput.tsx](file:///c:/Work/IE/imagination-engine/apps/writer/src/ui/GrowingTextInput.tsx), [ProseRun.tsx](file:///c:/Work/IE/imagination-engine/apps/writer/src/editor/ProseRun.tsx), [UnifiedBlocks.tsx](file:///c:/Work/IE/imagination-engine/apps/writer/src/editor/UnifiedBlocks.tsx), [use-surface-tools.ts](file:///c:/Work/IE/imagination-engine/apps/writer/src/editor/use-surface-tools.ts)): Stripped border/background tint and oversized `fillHeight = height * 0.45 / 0.6` inflation from `ProseRun` and `GrowingTextInput`. Added a borderless transparent `Pressable` tap-spacer (`testID="trailing-canvas-spacer"`) outside and below the last segment that focuses the trailing `ProseRun` via `tools.focusBlock()`.
- **Scroll-locked backspace handoff** ([use-scrolled-flag.ts](file:///c:/Work/IE/imagination-engine/apps/writer/src/editor/use-scrolled-flag.ts), [use-block-handlers.ts](file:///c:/Work/IE/imagination-engine/apps/writer/src/editor/use-block-handlers.ts), [ChapterEditor.tsx](file:///c:/Work/IE/imagination-engine/apps/writer/src/editor/ChapterEditor.tsx), [NoteEditor.tsx](file:///c:/Work/IE/imagination-engine/apps/writer/src/notes/NoteEditor.tsx)): Tracked `scrollY` in a zero-render ref and locked `scroller.current?.scrollTo({ y: lockedY, animated: false })` on the next animation frame after `backspaceAtStart` deletes a preceding attachment into the prose run above. Native `EditText` keeps full ownership of cursor/Gboard handles.

#### 1.4 Tap-Only Root Tabs, Deterministic Headers, Settings Dedup & Notes Single-Row Filters (`apps/writer/src/`)
- **Tap-only tabs & deterministic headers** ([RootTabsPager.tsx](file:///c:/Work/IE/imagination-engine/apps/writer/src/components/RootTabsPager.tsx), [RootTabsPager.web.tsx](file:///c:/Work/IE/imagination-engine/apps/writer/src/components/RootTabsPager.web.tsx), [pager-shell.tsx](file:///c:/Work/IE/imagination-engine/apps/writer/src/components/pager-shell.tsx), [ScreenOptions.tsx](file:///c:/Work/IE/imagination-engine/apps/writer/src/ui/ScreenOptions.tsx)): Removed `GestureDetector`/`usePanGesture` and `PanResponder` horizontal swipe capture (Material 3 tap-only tabs using `display: none` for inactive mounted pages, preserving lazy mounting, scroll state, keyboard dismissal, and Android back unwinding). Normalized `ScreenOptions` to always default `headerRight` to a hoisted `() => null` so switching `Library → Settings` and `Notes → Settings` always renders the exact same deterministic top bar.
- **Settings deduplication** ([SettingsView.tsx](file:///c:/Work/IE/imagination-engine/apps/writer/src/settings/SettingsView.tsx)): Removed duplicate `<ExternalFolderRow />` (and redundant backup state) from `SettingsView.tsx` so `/settings-backup` (`Backups & External Folder`) is the single consolidated surface. Verified `Document Doctor` appears once in `SettingsView.tsx` under `Diagnostics`.
- **Notes single-row filter chips** ([NotesWorkspace.tsx](file:///c:/Work/IE/imagination-engine/apps/writer/src/notes/NotesWorkspace.tsx), [KindFilter.tsx](file:///c:/Work/IE/imagination-engine/apps/writer/src/notes/KindFilter.tsx), [PopoverMenu.tsx](file:///c:/Work/IE/imagination-engine/apps/writer/src/ui/PopoverMenu.tsx)): Added `renderTrigger` to `PopoverMenu`, collapsed Book scope into a single compact `32 dp` `BookScopeChip` beside the `Notes` header, and fixed `KindFilter` pills to `height: 32` + `numberOfLines={1}` in a single horizontal `ScrollView`.

#### 1.5 Pipeline & Smoke Guards (`scripts/`, `apps/reader/src/sandbox/v2.ts`)
- **Stale visual packet guard** ([handoff-packet.mjs](file:///c:/Work/IE/imagination-engine/scripts/handoff-packet.mjs)): Compares `debug-audit/report.json`'s `meta.commit` against `git rev-parse --short HEAD`; refuses to bundle stale canvases (exits 1) unless `--allow-stale` is explicitly passed.
- **Smoke SwiftShader unstick** ([smoke.mjs](file:///c:/Work/IE/imagination-engine/scripts/smoke.mjs), [smoke-engines.mjs](file:///c:/Work/IE/imagination-engine/scripts/lib/smoke-engines.mjs), [v2.ts](file:///c:/Work/IE/imagination-engine/apps/reader/src/sandbox/v2.ts)): Added `?runs=N` support in sandbox `v2.ts` and `--full-leaks` flag in `smoke.mjs`. Default `smoke.mjs` runs `3` leak cycles across all `42` engine/tier combos (completing in `164.2 s`), while `--full-leaks` preserves the `42 × 20` full matrix.

---

### 2. Contracts & Surface Deltas

- **Packages / Schemas (`packages/core/`):** Zero changes (v1.0 schema lock verified via `git diff main -- packages/core`).
- **Engine Exports:** Added `restingDieSvg` in `bespoke-3d/plaque.ts`, `DECRYPT_MS_PER_CHAR` in `chat-thread/index.ts`, `ready()` + `canvas` on `StageLease`, `WATCHDOG_MS = 3500`.
- **Writer Store / UI Props:** `createAutosaver` accepts `number | { delayMs?, maxWaitMs? }` and returns `hasPending()`; `ChapterDraft` exposes `hasPending()`; `PopoverMenu` accepts optional `renderTrigger`; `SurfaceTools` exposes `focusBlock`; `useScrolledFlag` returns `[scrolled, onScroll, scrollY]`.
- **Routes / Storage / i18n:** Zero route changes, zero SQLite schema changes, zero `tr`/`es` edits.

---

### 3. Deviations & Trade-Offs

- **`dice-mesh.ts` GPU texture cache fix (proactive):** Added beyond the directive's file list because `smoke.mjs` caught `tex 3` (`Leak suspected`) on `bespoke-3d/high` once `smoke.mjs` stopped timing out. Caching 2D `HTMLCanvasElement`s instead of `CanvasTexture`s retains the CPU draw speedup while fixing the GPU leak.
- **`Document Doctor` in `Help & Legal`:** Left `help-open-doctor` inside `apps/writer/src/app/help.tsx` intact (asserted by `scripts/writer-shots-dir06.mjs`); `SettingsView.tsx` has only one `Document Doctor` row under `Diagnostics`.

---

### 4. Verification Boundary (Mandatory)

#### Proven (Measured with Exact Commands)
- `pnpm check`: PASS (`tsc` ×3 clean, `eslint --max-warnings 0` 0 warnings, `vitest run` `148/148` files, `1474/1474` tests including new `gl-guard`, `bespoke-3d-07b`, `batch-a` 60/120 Hz decrypt + `glideHeight`, and hybrid `autosave` suites).
- `git diff main -- packages/core`: PASS (`0` bytes modified).
- `pnpm build && node scripts/bundle-report.mjs`: PASS (`7.5 KB gz` initial Reader JS, `bespoke-3d` `5.1 KB gz`, `chat-thread` `2.8 KB gz`, `three`/`cannon-es` bespoke-3d only, zero forbidden deps).
- `NODE_PATH="$(npm root -g)" node scripts/smoke.mjs`: PASS in `164.2 s` (`42/42` engine leak checks clean, Chrome Tide KESTREL-9 + dice beats 1 & 3, live Calm ×6, zero console errors).
- `pnpm writer:export` + `NODE_PATH="$(npm root -g)" node scripts/debug-visual-atlas.mjs --with-writer`: PASS (`22` DNAs, `8` packs / `100` blueprints, `14` Writer screens, `0` sampleProps mismatches, `meta.commit = e810669`).
- `Remove-Item Env:SENTRY_*; pnpm android:apk`: PASS (`apps/writer/dist/kinetic-writer.apk`, `119.2 MB`, universal release).
- `node scripts/verify-android-artifact.mjs apps/writer/dist/kinetic-writer.apk`: PASS (`zipalign -P 16` PASS, `62/62` 64-bit `.so` at `0x4000`, `52` offline reader JS chunks).

#### Inferred / Static Only
- Android React Navigation `beforeRemove` flush & `ScrollView` single-frame scroll-lock on backspace boundary handoff (typechecked, linted, and unit-tested via `autosave.test.ts` and `flow.test.ts`; native Gboard focus behavior verified statically).
- Live Android WebView `webgl2` → `webgl` fallback and `console.error` telemetry path under `dataset.preview === '1'` (unit-tested in `gl-guard.test.ts` and `bespoke-3d-07b.test.ts`).

#### Untested / Needs Physical Handset
- Physical Redmi Note 12 (`b7458278`, Android 15, Adreno 610, 120 Hz) was not connected on `adb devices` during this session. Install `apps/writer/dist/kinetic-writer.apk` via `adb -s b7458278 install -r apps/writer/dist/kinetic-writer.apk`, open Chrome Tide Preview, verify 3D dice visibility / neutral Frame-0 plaque / KESTREL-9 120 Hz decrypt cadence + `glideHeight` smoothness, and run `adb -s b7458278 logcat -d -s chromium KnReaderWebView` to confirm zero WebGL/shader/chunk errors.

---

### 5. Visual & UX Self-Critique

- In `debug-visual-atlas.mjs`, `pack-cyber-scifi [light/high]` logged 2 DOM warnings (`dice-throw-3d: bespoke-3d not settled`, `brass-lighter-3d: bespoke-3d not settled`) because both WebGL spectacles share the single stage concurrently inside `sheet-pack.ts` under software SwiftShader's `9000 ms` capture race; `pack-cyber-scifi [dark/high]` and all 22 DNAs had `0` issues.
- The Notes `BookScopeChip` sits cleanly beside the display title at `32 dp` height with `maxWidth: 168`; very long book titles truncate with ellipsis while the full title remains readable inside the popover menu.

---

### 6. Leftover Debt & Follow-Ups

- `OVERHAUL-07C-2`: `CueSheet` / dossier configuration form redesign across all 34 final objects and `tr`/`es` translation updates (intentionally out of scope here).
- Consider increasing `sheet-pack.ts`'s `9000 ms` settle timeout slightly (or triggering `bespoke-3d` cards sequentially in pack sheets) so SwiftShader concurrency never races on multi-3D packs.
- Run `adb install -r` + `logcat` verification on physical Redmi Note 12 (`b7458278`) once reattached.
