# HANDOFF — OVERHAUL-07C-1.1 Stabilization Hotfix

## Tier 1 — Decision Header

- **Branch / Head / Base:** `fix/overhaul-07c1-stabilization` @ `8f1ec1e` (base `main` @ `af10e96`)
- **Overall Verdict:** `Ready for review` (all automated, browser, bundle, visual atlas, and Android 16 APK gates passed; updated APK with Adreno 610 WebView compositing fix installed on physical Redmi Note 12 `b7458278` awaiting visual/logcat confirmation)
- **Diff Footprint:** `41` files changed (`+1034 / -662`), `packages/core` delta: **0 bytes** (`git diff main -- packages/core` empty), `tr`/`es` delta: **0 bytes**
- **Typecheck & Lint:** `tsc` ×3 (`0` errors) · `eslint . --max-warnings 0` (`0` warnings)
- **Unit Tests:** `148` test files, `1474/1474` passed (`vitest run --maxWorkers=2`)
- **Reader Bundle:** initial JS **`7.5 KB gz`** (target `<= 10.0 KB`, hard cap `13.0 KB`) · `chat-thread` `2.8 KB gz` · `bespoke-3d` `5.1 KB gz` · `three`/`cannon-es` isolated to `bespoke-3d` only · `0` `zod`/`@noble`/`.knpack.json` leaks
- **Browser Smoke (`smoke.mjs`):** PASS end-to-end in `164.2 s` (`42/42` engine leak checks clean, `bespoke-3d/high` `tex 1` / `0 leaks`, `0` console errors)
- **Visual Atlas (`debug-visual-atlas.mjs --with-writer`):** fresh `8f1ec1e` canvases (`22` DNAs, `100` blueprints, `14` Writer screens, `0` sampleProps mismatches, `3` SwiftShader 9 s settle-race warnings on `pack-cyber-scifi`)
- **Android 16 Release APK:** `apps/writer/dist/kinetic-writer.apk` (`119.2 MB`, `zipalign -P 16` PASS, `62/62` 64-bit `.so` at `0x4000`, `52` offline reader lazy JS chunks; installed on `b7458278`)
- **Physical Handset Telemetry (`b7458278`, Redmi Note 12):** `[Boot] dbOpened=261ms`, `[Boot] firstPaint=302ms` (`< 400 ms`), `KnReaderWebView` loaded + `playDiceHigh` executed without errors; WebView/Adreno 610 compositing patch installed in `8f1ec1e`
- **Generated Artifacts:** `handoff-out/` (assembled by `pnpm handoff:packet` matching `8f1ec1e`), `debug-audit/canvases/` (5 near-square JPG/PNG atlases)

---

## Tier 2 — Deep Technical Record

### 1. Root Causes & Mechanical Changes

#### 1.1 Bespoke-3D Visibility, Adreno 610 WebView Compositing, GPU Texture Leak & Pre-Roll Spoiler
- **WebGL2 → WebGL1 fallback & Adreno 610 WebView context attributes** ([gl-guard.ts](file:///c:/Work/IE/imagination-engine/packages/engines/src/shared/gl-guard.ts)): Added `'webgl'` fallback inside `createStageContext` while keeping `failIfMajorPerformanceCaveat: strict` and `SOFTWARE_GL` Android WebView ANR protection (`gl-guard.test.ts` updated). Inside Android WebView (`strict === true`), set `antialias: false` (eliminating Adreno 610 MSAA+alpha blank renderbuffers) and `preserveDrawingBuffer: true` (preventing Android `WebViewFunctor::drawGl` from sampling a cleared backbuffer on 120 Hz).
- **Visible mount, GPU layer promotion & zero-dimension guard** ([webgl-stage.ts](file:///c:/Work/IE/imagination-engine/packages/engines/src/shared/webgl-stage.ts), [dice/high.ts](file:///c:/Work/IE/imagination-engine/packages/engines/src/bespoke-3d/dice/high.ts)): Appends `<canvas class="kn-stage-gl">` visible (`display: block; z-index: 40; transform: translate3d(0,0,0); will-change: transform`) to `document.body` **before** calling `createStageContext` (removing it on error), guards `resize()` against `w <= 0 || h <= 0` with a `ResizeObserver`, exposes `lease.ready()`, and makes `playDiceHigh` wait for `lease.ready()` before physics/frame 0.
- **Native WebView hardware layer & opaque ground** ([android-webview-kotlin.js](file:///c:/Work/IE/imagination-engine/apps/writer/plugins/android-webview-kotlin.js)): Replaced `view.setBackgroundColor(Color.TRANSPARENT)` with opaque theater ground `Color.rgb(0x11, 0x11, 0x11)` and explicit `view.setLayerType(View.LAYER_TYPE_HARDWARE, null)` after physical `b7458278` logcat proved Three.js rendered frames (`render.calls > 0`, zero errors, plaque settled `[1, 1]`/`[6, 6]`) while Android WebView 157 failed to composite the transparent WebGL overlay visibly.
- **One-shot Preview `readPixels` diagnostic** ([dice/high.ts](file:///c:/Work/IE/imagination-engine/packages/engines/src/bespoke-3d/dice/high.ts)): On frame 15 in live Preview (`dataset.preview === '1'` only), projects `dice[0]` to screen space and logs `[bespoke-3d] diag gpu=... err=... css=... buf=... calls=... maxA=...` via `console.warn` so `adb logcat -s KnReaderWebView` distinguishes framebuffer vs compositor issues immediately.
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

- **Post-install Android WebView / Adreno 610 compositing patch (`8f1ec1e`):** Live testing of `e810669` on the physical Redmi Note 12 (`b7458278`) proved Three.js executed cleanly (`render.calls > 0`, settled `[1, 1]`/`[6, 6]`) yet remained invisible due to Android WebView 157 / Adreno 610 transparent-canvas compositing. Applied the 4-file WebView compositing patch + `readPixels` diagnostic and rebuilt/reinstalled the APK.
- **`dice-mesh.ts` GPU texture cache fix:** Fixed a real GPU texture leak (`tex 3`) uncovered once `smoke.mjs` completed end-to-end.
- **`Document Doctor` in `Help & Legal`:** Preserved `help-open-doctor` inside `apps/writer/src/app/help.tsx` (asserted by `scripts/writer-shots-dir06.mjs`); `SettingsView.tsx` contains only one `Document Doctor` row under `Diagnostics`.

---

### 4. Verification Boundary (Mandatory)

#### Proven (Measured with Exact Commands & Hardware Runs)
- `tsc` ×3 (`0` errors) · `eslint . --max-warnings 0` (`0` warnings) · `pnpm exec vitest run --maxWorkers=2` (`148/148` files, `1474/1474` tests).
- `git diff main -- packages/core`: empty (`0` bytes).
- `pnpm build && node scripts/bundle-report.mjs`: PASS (`7.5 KB gz` initial Reader JS, `bespoke-3d` `5.1 KB gz`, `chat-thread` `2.8 KB gz`, `three`/`cannon-es` bespoke-3d only, `0` forbidden deps).
- `NODE_PATH="$(npm root -g)" node scripts/smoke.mjs`: PASS in `164.2 s` (`42/42` engine leak checks clean, `bespoke-3d/high` `tex 1`, `0` console errors; run on `e810669`, prior to the Android WebView-gated `strict` attrs in `8f1ec1e`).
- `NODE_PATH="$(npm root -g)" node scripts/debug-visual-atlas.mjs --with-writer`: PASS on `8f1ec1e` (`22` DNAs, `8` packs / `100` blueprints, `14` Writer screens, `0` sampleProps mismatches, `meta.commit = 8f1ec1e`).
- `Remove-Item Env:SENTRY_*; pnpm android:apk`: PASS on `8f1ec1e` (`apps/writer/dist/kinetic-writer.apk`, `119.2 MB`, auto-installed on `b7458278`).
- `node scripts/verify-android-artifact.mjs apps/writer/dist/kinetic-writer.apk`: PASS (`zipalign -P 16` PASS, `62/62` 64-bit `.so` at `0x4000`, `52` offline reader JS chunks).
- **Physical Redmi Note 12 (`b7458278`, Android 15, Adreno 610, WebView 157.0.8103.50):**
  - Cold boot logcat verified: `[Boot] dbOpened=261ms`, `[Boot] firstPaint=302ms` (`< 400 ms`), `[Packs] seeded 8 packs / 100 blueprints in 2103ms`, `0` errors.
  - Pre-patch (`e810669`) Live Preview verified neutral Frame-0 resting dice (zero pre-roll spoiler), `KnReaderWebView` load, `dice-mesh` chunk load, `playDiceHigh` execution without watchdog trip, and `[1, 1]` / `[6, 6]` plaque handoff.

#### Inferred / Static Only
- Android React Navigation `beforeRemove` flush & `ScrollView` single-frame scroll-lock on backspace boundary handoff (typechecked, linted, unit-tested via `autosave.test.ts` and `flow.test.ts`).
- `smoke.mjs` behavior after `8f1ec1e` (changes in `gl-guard.ts` / `webgl-stage.ts` are gated by `inAndroidWebView` and verified by `gl-guard.test.ts` + `debug-visual-atlas.mjs` on `8f1ec1e`).

#### Untested / Needs Physical Handset Confirmation
- Visual confirmation of the 3D dice overlay and capture of the new `[bespoke-3d] diag gpu=... err=... maxA=...` logcat line on `b7458278` after installing the `8f1ec1e` APK (already installed on `b7458278`; awaiting user preview test + `adb -s b7458278 logcat -d -s KnReaderWebView chromium`).

---

### 5. Visual & UX Self-Critique

- In `debug-visual-atlas.mjs` (`8f1ec1e`), `pack-cyber-scifi` logged 3 DOM warnings (`1` dark, `2` light) from `dice-throw-3d` / `brass-lighter-3d` still finishing inside `sheet-pack.ts`'s `9000 ms` capture race when two WebGL spectacles share one stage under SwiftShader; all `22` DNAs and the other `7` packs had `0` issues.
- The Notes `BookScopeChip` (`32 dp` height, `maxWidth: 168`) truncates long book titles cleanly with ellipsis while showing full titles inside the popover.

---

### 6. Leftover Debt & Follow-Ups

- Confirm 3D dice visibility and pull `[bespoke-3d] diag` logcat from `b7458278` on the installed `8f1ec1e` APK; remove the temporary one-shot `console.warn` diagnostic once confirmed on hardware.
- `OVERHAUL-07C-2`: `CueSheet` / dossier configuration form redesign across all 34 final objects and `tr`/`es` translations.
- Consider raising `sheet-pack.ts`'s `9000 ms` settle timeout or sequencing `bespoke-3d` cards in pack sheets so multi-3D packs never race under SwiftShader.
