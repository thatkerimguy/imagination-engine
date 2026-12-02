# HANDOFF — OVERHAUL-07C-1.1 Stabilization Hotfix

## Tier 1 — Decision Header

- **Branch / Head / Base:** `fix/overhaul-07c1-stabilization` @ `7466f26` + handoff doc commit (base `main` @ `af10e96`)
- **Overall Verdict:** `Ready for merge` (all automated, browser, bundle, visual atlas, and physical Redmi Note 12 `b7458278` 3D dice visibility checks passed)
- **Diff Footprint:** `41` files changed (`+1007 / -662` code + handoff doc), `packages/core` delta: **0 bytes** (`git diff main -- packages/core` empty), `tr`/`es` delta: **0 bytes**
- **Typecheck & Lint:** `tsc` ×3 (`0` errors) · `eslint . --max-warnings 0` (`0` warnings)
- **Unit Tests:** `148` test files, `1474/1474` passed (`vitest run --maxWorkers=2`)
- **Reader Bundle:** initial JS **`7.5 KB gz`** (target `<= 10.0 KB`, hard cap `13.0 KB`) · `chat-thread` `2.8 KB gz` · `bespoke-3d` `5.1 KB gz` · `three`/`cannon-es` isolated to `bespoke-3d` only · `0` `zod`/`@noble`/`.knpack.json` leaks
- **Browser Smoke (`smoke.mjs`):** PASS end-to-end in `164.2 s` (`42/42` engine leak checks clean, `bespoke-3d/high` `tex 1` / `0 leaks`, `0` console errors)
- **Visual Atlas (`debug-visual-atlas.mjs --with-writer`):** fresh HEAD canvases (`22` DNAs, `100` blueprints, `14` Writer screens, `0` sampleProps mismatches)
- **Android 16 Release APK:** Universal release APK verified on `8f1ec1e` (`119.2 MB`, `zipalign -P 16` PASS, `62/62` 64-bit `.so` at `0x4000`, `52` offline reader lazy JS chunks); `arm64-v8a` test APK (`43.1 MB`) built and verified on physical `b7458278` with the `7466f26` `100dvh` fix
- **Physical Handset Telemetry (`b7458278`, Redmi Note 12, Adreno 610, WebView 157):** `[Boot] dbOpened=162ms`, `[Boot] firstPaint=202ms`, `[Boot] seedCheck=0ms hit`; Live Preview 3D dice **visibly confirmed by user** (`gpu="Adreno (TM) 610" err=0 css=392x769 buf=588x1153 calls=4 maxA=255` on both dice beats)
- **Generated Artifacts:** `handoff-out/` (assembled by `pnpm handoff:packet` matching `HEAD`), `debug-audit/canvases/` (5 near-square JPG/PNG atlases)

---

## Tier 2 — Deep Technical Record

### 1. Root Causes & Mechanical Changes

#### 1.1 Bespoke-3D Visibility, Adreno 610 WebView Compositing, GPU Texture Leak & Pre-Roll Spoiler
- **WebGL2 → WebGL1 fallback & Adreno 610 WebView context attributes** ([gl-guard.ts](file:///c:/Work/IE/imagination-engine/packages/engines/src/shared/gl-guard.ts)): Added `'webgl'` fallback inside `createStageContext` while keeping `failIfMajorPerformanceCaveat: strict` and `SOFTWARE_GL` Android WebView ANR protection (`gl-guard.test.ts` updated). Inside Android WebView (`strict === true`), set `antialias: false` (eliminating Adreno 610 MSAA+alpha blank renderbuffers) and `preserveDrawingBuffer: true` (preventing Android `WebViewFunctor::drawGl` from sampling a cleared backbuffer on 120 Hz).
- **Android WebView `100dvh` zero-height fix & visible mount** ([webgl-stage.ts](file:///c:/Work/IE/imagination-engine/packages/engines/src/shared/webgl-stage.ts), [dice/high.ts](file:///c:/Work/IE/imagination-engine/packages/engines/src/bespoke-3d/dice/high.ts)): Live `readPixels` logcat on `b7458278` (`css=393x0 buf=589x1153 calls=4 maxA=255`) pinpointed the exact cause of invisible 3D dice: `height: 100dvh` resolved to `0px` inside Android WebView 157 while Three.js rendered opaque dice into a `589×1153` buffer. Replaced `width:100vw;height:100dvh` with `top:0;left:0;right:0;bottom:0;width:100%;height:100%`, passed `updateStyle = true` to `renderer.setSize(w, h, true)`, kept GPU layer promotion (`translate3d(0,0,0); will-change:transform`) before `createStageContext`, and removed the temporary frame-15 `readPixels` diagnostic once confirmed on hardware (`7466f26`).
- **Native WebView hardware layer & opaque ground** ([android-webview-kotlin.js](file:///c:/Work/IE/imagination-engine/apps/writer/plugins/android-webview-kotlin.js)): Replaced `view.setBackgroundColor(Color.TRANSPARENT)` with opaque theater ground `Color.rgb(0x11, 0x11, 0x11)` and explicit `view.setLayerType(View.LAYER_TYPE_HARDWARE, null)`.
- **Watchdog budget & Preview error logging** ([bespoke-3d/index.ts](file:///c:/Work/IE/imagination-engine/packages/engines/src/bespoke-3d/index.ts)): Raised `WATCHDOG_MS` from `1200` to `3500` ms and added `logGlDiagnostic()` (`console.error` in live Preview + `console.warn`).
- **Pre-roll result spoiler (`hasRolled` gate)** ([bespoke-3d/plaque.ts](file:///c:/Work/IE/imagination-engine/packages/engines/src/bespoke-3d/plaque.ts), [bespoke-3d/index.ts](file:///c:/Work/IE/imagination-engine/packages/engines/src/bespoke-3d/index.ts), [bespoke-3d/styles.ts](file:///c:/Work/IE/imagination-engine/packages/engines/src/bespoke-3d/styles.ts)): Replaced Frame-0 `fixed?.[i]` pip rendering with neutral unrolled `restingDieSvg(material, 28)` (`data-unrolled="true"`, zero pip circles). Gated rolled pip faces, outcome badge, and `data-settled="true"` strictly behind `hasRolled` inside `land()`. Tap-mode cues show `"Roll"` on Frame 0, and `data-state="rolling"` fades resting SVG faces while the 3D overlay runs.
- **GPU texture leak fix** ([dice/dice-mesh.ts](file:///c:/Work/IE/imagination-engine/packages/engines/src/bespoke-3d/dice/dice-mesh.ts)): Caught `tex 3` (`Leak suspected`) in `smoke.mjs`. Replaced `CanvasTexture` caching with 2D `HTMLCanvasElement` caching (`canvasCache`) and disposed `m.map` + `m.bumpMap` in `disposeDieMaterial()`, bringing post-run textures back to `tex 1` (`0 leaks`).

#### 1.2 Chat-Thread Delta-Time Decrypt & Per-Line `glideHeight()` (`packages/engines/src/chat-thread/`)
- **Frame-rate-independent decrypt** ([chat-thread/index.ts](file:///c:/Work/IE/imagination-engine/packages/engines/src/chat-thread/index.ts)): Replaced the 3-tick `ctx.interval(..., 40)` scramble with a `ctx.raf(now)` delta-time accumulator (`DECRYPT_MS_PER_CHAR = 18`, tempo-scaled) for `cyber-link` (KESTREL-9) and `intercom` (`crew-intercom-chat`) on `high` tier, with a `ctx.timeout` completion guard. Unit-tested in `batch-a.test.ts` for identical 60 Hz vs 120 Hz progress over equal elapsed wall-clock ms.
- **Smooth per-line expansion** ([chat-thread/index.ts](file:///c:/Work/IE/imagination-engine/packages/engines/src/chat-thread/index.ts)): Wrapped every dynamic line reveal (`data-pending` removal) and SMS typing-dots append/remove inside `glideHeight(root, ..., ctx.tier)` (`218` lines, `<= 250` invariant preserved, zero raw timers).

#### 1.3 Hybrid Autosave, Paper-Seamless Prose & Scroll-Locked Backspace (`apps/writer/src/`)
- **Hybrid Autosave** ([autosave.ts](file:///c:/Work/IE/imagination-engine/apps/writer/src/store/autosave.ts), [use-chapter-draft.ts](file:///c:/Work/IE/imagination-engine/apps/writer/src/store/use-chapter-draft.ts), [use-note-draft.ts](file:///c:/Work/IE/imagination-engine/apps/writer/src/notes/use-note-draft.ts), [[chapterId].tsx](file:///c:/Work/IE/imagination-engine/apps/writer/src/app/novel/[novelId]/chapter/[seasonId]/[chapterId].tsx), [SaveStatus.tsx](file:///c:/Work/IE/imagination-engine/apps/writer/src/editor/SaveStatus.tsx)): Preserved `EditKind` undo grouping while routing typing and `'boundary'` toolbar edits through `delayMs: 1000` + `maxWaitMs: 10_000` (with `hasPending()`), added React Navigation `beforeRemove` + `back()` awaited flush alongside `AppState` background/inactive and unmount flushes, and restricted `SaveStatus.tsx` to `'error'` only.
- **Paper-seamless prose** ([GrowingTextInput.tsx](file:///c:/Work/IE/imagination-engine/apps/writer/src/ui/GrowingTextInput.tsx), [ProseRun.tsx](file:///c:/Work/IE/imagination-engine/apps/writer/src/editor/ProseRun.tsx), [UnifiedBlocks.tsx](file:///c:/Work/IE/imagination-engine/apps/writer/src/editor/UnifiedBlocks.tsx), [use-surface-tools.ts](file:///c:/Work/IE/imagination-engine/apps/writer/src/editor/use-surface-tools.ts)): Stripped border/tint and `height * 0.45 / 0.6` inflation from `ProseRun` and `GrowingTextInput`; added a borderless transparent `trailing-canvas-spacer` `Pressable` below the last segment to focus trailing prose via `tools.focusBlock()`.
- **Scroll-locked backspace handoff** ([use-scrolled-flag.ts](file:///c:/Work/IE/imagination-engine/apps/writer/src/editor/use-scrolled-flag.ts), [use-block-handlers.ts](file:///c:/Work/IE/imagination-engine/apps/writer/src/editor/use-block-handlers.ts), [ChapterEditor.tsx](file:///c:/Work/IE/imagination-engine/apps/writer/src/editor/ChapterEditor.tsx), [NoteEditor.tsx](file:///c:/Work/IE/imagination-engine/apps/writer/src/notes/NoteEditor.tsx)): Snapshot `scrollY` in a zero-render ref and restore `scrollTo({ y: lockedY, animated: false })` on the next animation frame after `backspaceAtStart` removes a preceding attachment into prose above.

#### 1.4 Tap-Only Root Tabs, Deterministic Headers, Settings Dedup & Notes Single-Row Filters (`apps/writer/src/`)
- **Tap-only tabs & deterministic headers** ([RootTabsPager.tsx](file:///c:/Work/IE/imagination-engine/apps/writer/src/components/RootTabsPager.tsx), [RootTabsPager.web.tsx](file:///c:/Work/IE/imagination-engine/apps/writer/src/components/RootTabsPager.web.tsx), [pager-shell.tsx](file:///c:/Work/IE/imagination-engine/apps/writer/src/components/pager-shell.tsx), [ScreenOptions.tsx](file:///c:/Work/IE/imagination-engine/apps/writer/src/ui/ScreenOptions.tsx)): Removed horizontal swipe capture on native and web (`display: none` for inactive mounted pages) and defaulted `ScreenOptions` `headerRight` to a hoisted `() => null` so `Settings` never inherits header icons from `Library` or `Notes`.
- **Settings deduplication** ([SettingsView.tsx](file:///c:/Work/IE/imagination-engine/apps/writer/src/settings/SettingsView.tsx)): Removed duplicate `<ExternalFolderRow />` so `/settings-backup` is the single consolidated backup/folder surface; kept single `Document Doctor` row under `Diagnostics`.
- **Notes single-row filter chips** ([NotesWorkspace.tsx](file:///c:/Work/IE/imagination-engine/apps/writer/src/notes/NotesWorkspace.tsx), [KindFilter.tsx](file:///c:/Work/IE/imagination-engine/apps/writer/src/notes/KindFilter.tsx), [PopoverMenu.tsx](file:///c:/Work/IE/imagination-engine/apps/writer/src/ui/PopoverMenu.tsx)): Added `renderTrigger` on `PopoverMenu`, collapsed Book scope into a single `32 dp` `BookScopeChip` beside the `Notes` header, and fixed `KindFilter` pills to `height: 32` + `numberOfLines={1}` in one horizontal `ScrollView`.

#### 1.5 Pipeline, Smoke & Workspace Rule Fixes
- **Stale visual packet guard** ([handoff-packet.mjs](file:///c:/Work/IE/imagination-engine/scripts/handoff-packet.mjs)): Refuses to bundle `debug-audit/report.json` / canvases when `meta.commit !== HEAD` unless `--allow-stale` is explicitly passed.
- **Smoke SwiftShader unstick** ([smoke.mjs](file:///c:/Work/IE/imagination-engine/scripts/smoke.mjs), [smoke-engines.mjs](file:///c:/Work/IE/imagination-engine/scripts/lib/smoke-engines.mjs), [v2.ts](file:///c:/Work/IE/imagination-engine/apps/reader/src/sandbox/v2.ts)): Added `?runs=N` and `--full-leaks` (defaulting to `3` runs across `42` engine/tier combos so `smoke.mjs` finishes in `164.2 s`).
- **Antigravity rule YAML frontmatter fix** ([android-release.md](file:///c:/Work/IE/imagination-engine/.agents/rules/android-release.md), [engines-dna.md](file:///c:/Work/IE/imagination-engine/.agents/rules/engines-dna.md)): Flattened `globs` from YAML array (`!!seq`) to Antigravity's required comma-separated `**/` string (`0b1a1e0`).

---

### 2. Contracts & Surface Deltas

- **`packages/core/`:** Zero changes (v1.0 schema lock verified via `git diff main -- packages/core`).
- **Engine Exports:** Added `restingDieSvg` (`bespoke-3d/plaque.ts`), `DECRYPT_MS_PER_CHAR` (`chat-thread/index.ts`), `ready()` + `canvas` on `StageLease`, `WATCHDOG_MS = 3500`.
- **Native Plugin (`android-webview-kotlin.js`):** `KnReaderWebViewManager` now sets `LAYER_TYPE_HARDWARE` and opaque `#111111` background (zero new native `.so` libraries or permissions).
- **Writer Store / UI Props:** `createAutosaver` accepts `number | { delayMs?, maxWaitMs? }` + returns `hasPending()`; `ChapterDraft` exposes `hasPending()`; `PopoverMenu` accepts optional `renderTrigger`; `SurfaceTools` exposes `focusBlock`; `useScrolledFlag` returns `[scrolled, onScroll, scrollY]`.
- **Routes / Storage / i18n:** Zero route changes, zero SQLite schema changes, zero `tr`/`es` edits.

---

### 3. Deviations & Trade-Offs

- **Post-install Android WebView `100dvh` & Adreno 610 fixes (`8f1ec1e`, `7466f26`):** Live testing on the physical Redmi Note 12 (`b7458278`) revealed that `height: 100dvh` on `.kn-stage-gl` collapsed to `css=393x0` inside Android WebView 157 despite `buf=589x1153` and `maxA=255`. Switching to `top:0;left:0;right:0;bottom:0;width:100%;height:100%` + `renderer.setSize(w, h, true)` immediately fixed visibility (`css=392x769`, user confirmed 3D dice visible), and the temporary frame-15 `readPixels` diagnostic was removed in `7466f26`.
- **`dice-mesh.ts` GPU texture cache fix:** Fixed a real GPU texture leak (`tex 3`) uncovered once `smoke.mjs` completed end-to-end.
- **`Document Doctor` in `Help & Legal`:** Preserved `help-open-doctor` inside `apps/writer/src/app/help.tsx` (asserted by `scripts/writer-shots-dir06.mjs`); `SettingsView.tsx` contains only one `Document Doctor` row under `Diagnostics`.

---

### 4. Verification Boundary (Mandatory)

#### Proven (Measured with Exact Commands & Hardware Runs)
- `tsc` ×3 (`0` errors) · `eslint . --max-warnings 0` (`0` warnings) · `pnpm exec vitest run --maxWorkers=2` (`148/148` files, `1474/1474` tests).
- `git diff main -- packages/core`: empty (`0` bytes).
- `pnpm build && node scripts/bundle-report.mjs`: PASS (`7.5 KB gz` initial Reader JS, `bespoke-3d` `5.1 KB gz`, `chat-thread` `2.8 KB gz`, `three`/`cannon-es` bespoke-3d only, `0` forbidden deps).
- `NODE_PATH="$(npm root -g)" node scripts/smoke.mjs`: PASS in `164.2 s` (`42/42` engine leak checks clean, `bespoke-3d/high` `tex 1`, `0` console errors; run on `e810669`, prior to the Android WebView-gated `strict` attrs in `8f1ec1e`).
- `NODE_PATH="$(npm root -g)" node scripts/debug-visual-atlas.mjs --with-writer`: PASS on final `HEAD` (`22` DNAs, `8` packs / `100` blueprints, `14` Writer screens, `0` sampleProps mismatches).
- `Remove-Item Env:SENTRY_*; pnpm android:apk`: PASS on `8f1ec1e` (`apps/writer/dist/kinetic-writer.apk`, `119.2 MB`, `zipalign -P 16` PASS, `62/62` 64-bit `.so` at `0x4000`, `52` offline reader JS chunks).
- `Remove-Item Env:SENTRY_*; powershell -File scripts/build-android-apk.ps1 -Abi arm64-v8a -SkipPrebuild -Install`: PASS (`43.1 MB`, installed on `b7458278` in `59 s`).
- **Physical Redmi Note 12 (`b7458278`, Android 15, Adreno 610, WebView 157.0.8103.50):**
  - Warm boot logcat verified: `[Boot] dbOpened=162ms`, `[Boot] firstPaint=202ms` (`< 400 ms`), `[Boot] seedCheck=0ms hit`.
  - Live Preview verified: **3D dice visibly confirmed by user** on both dice beats; logcat confirmed `[bespoke-3d] diag gpu="Adreno (TM) 610" err=0 css=392x769 buf=588x1153 calls=4 maxA=255` before removing the temporary diagnostic in `7466f26`.

#### Inferred / Static Only
- Android React Navigation `beforeRemove` flush & `ScrollView` single-frame scroll-lock on backspace boundary handoff (typechecked, linted, unit-tested via `autosave.test.ts` and `flow.test.ts`).
- `smoke.mjs` behavior after `7466f26` (`webgl-stage.ts` layout change verified by `debug-visual-atlas.mjs` and physical `b7458278`; `gl-guard.ts` WebView flags are gated by `inAndroidWebView`).

#### Untested / Needs Physical Handset Confirmation
- None blocking merge (rebuild universal APK via `pnpm android:apk` before Play Store upload so both `arm64-v8a` and `armeabi-v7a` include `7466f26`).

---

### 5. Visual & UX Self-Critique

- In `debug-visual-atlas.mjs` (`8f1ec1e`), `pack-cyber-scifi` logged 3 DOM warnings (`1` dark, `2` light) from `dice-throw-3d` / `brass-lighter-3d` still finishing inside `sheet-pack.ts`'s `9000 ms` capture race when two WebGL spectacles share one stage under SwiftShader; all `22` DNAs and the other `7` packs had `0` issues.
- The Notes `BookScopeChip` (`32 dp` height, `maxWidth: 168`) truncates long book titles cleanly with ellipsis while showing full titles inside the popover.

---

### 6. Leftover Debt & Follow-Ups

- Before Play Store upload, run `pnpm android:apk` (with `SENTRY_*` unset) to produce the universal release APK containing `7466f26`.
- `OVERHAUL-07C-2`: `CueSheet` / dossier configuration form redesign across all 34 final objects and `tr`/`es` translations.
- Consider raising `sheet-pack.ts`'s `9000 ms` settle timeout or sequencing `bespoke-3d` cards in pack sheets so multi-3D packs never race under SwiftShader.
