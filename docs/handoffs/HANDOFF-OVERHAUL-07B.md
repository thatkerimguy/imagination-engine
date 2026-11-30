# HANDOFF — OVERHAUL-07B: v2 Constitution & Harness, Handset Fixes, Visual Atlas Craft Pass, WAAPI Multi-View Windows & Prose-First UX

## Tier 1 — Decision Header

- **Branch / base:** `feat/overhaul-07b-craft-windows-ux-harness` @ `3ee27ca`, cut from `main` @ `ddaf80f` (07A merged). 18 commits.
- **Verdict:** **Ready for review / merge.** Every automated gate is green. One handset-class ANR was found on the emulator during this pass and fixed (§1.4). It is proven fixed on the emulator, but a physical handset still needs checking.
- **Diff footprint:** 242 files, +7,016 / −2,116. `packages/core` touched **only** in the authorized `src/dna/` (4 files, +46/−43). No new npm or native deps, no new `.so`.
- **Reader:** initial JS **12.0 KB gz** (limit 13.0, now enforced in `bundle-report.mjs`). Zero `zod`, `@noble/*` and `.knpack.json` in `apps/reader/dist`.
- **Quality gates:** `pnpm check` 159 files / **1,533 tests** green · ESLint 0 warnings · critic **100/100** static + **200/200** Gate 5 renders, 0 problems · `smoke` 31✅ · `smoke-packs` PASS · `writer-shots` **177✅ / 0❌** · `smoke-publish` 32✅ · 0 console/page errors across all of them.
- **Visual atlas:** `debug-visual-atlas --with-writer --split-themes` → **0 DOM warnings, 0 sampleProps mismatches** (was 20). Dark page grounds `rgb(0..6)` → `rgb(15..26)`. `bespoke-3d` dice plaque **68 px → 110 px** in light mode.
- **Emulator boot (`kn_api36_16k`, release APK via `pnpm android:apk`):**
  - Clean install: `[Boot] firstPaint=291ms` (was ≈2.8 s behind the pack seed). The seed now runs after paint (1,829 ms).
  - Warm relaunch: `TotalTime` 751 / 779 ms, `firstPaint` 326 / 317 ms.
- **Emulator native checks:**
  - `verify-android-artifact`: **62/62** 64-bit `.so` at `0x4000`, reader assets PASS (45 JS chunks incl. lazy).
  - `KnVibration`: `dumpsys vibrator_manager` → `usage: MEDIA`, steps 55/75/80 ms at amplitude 1.00.
  - 0 ANR after the GL guard (2/2 before).
- **Attached (git-ignored, not committed):**
  - `debug-audit/report.json` and `debug-audit/index.html`.
  - `debug-audit/canvases/01-master-all-22-dnas.jpg`, `02-master-blueprints-dark.jpg`, `02-master-blueprints-light.jpg`, `03-master-writer-ui.jpg`.
  - `qa-shots-overhaul07b/`.
  - Emulator shots in `%TEMP%`: `kn07b-dev-editor-collapsed.png`, `kn07b-dev-preview-dice.png` (the ANR), `kn07b-dev-preview-auto-fixed.png`, `kn07b-dev-preview-lite.png`.

---

## Tier 2 — Deep Technical Record

### 1. Root causes & mechanical changes

#### 1.1 Phase 0 — constitution & harness

- **`CLAUDE.md` v2:**
  - Replaced the v1 map (`packages/modules`, `bl-dice-3d`, frozen-at-`0246947`, `docs/qa/pass-<n>`) with the real v2 map: 14 engines in 4 Physical Archetypes, 22 DNAs, a factory with 8 signed packs / 100 blueprints, and the Writer `gimmicks/`.
  - §2 now explicitly _allows_ LitRPG diegetic panels and declarative multi-view windows.
  - §7 adds the 13.0 KB budget, the core-frozen-unless-authorized rule, the 250/300 line rule, the Android release invariants, `NODE_PATH`, and "never Vitest during Gradle".
  - New §8 Editorial Voice Rules and §9 Two-Tier Uncapped Handoff Protocol (this file follows it).
- **`.claude/settings.json`:** `Read` and `Edit` deny for `**/*.knkey`, `**/*.key`, `**/*.pem` and `**/*prod-2026*`.
- **`hooks/block-destructive.mjs`:** now blocks `git reset --hard`, `git clean -f/-d`, `wrangler deploy`, `wrangler r2 object put` and `upload-r2.mjs --apply`. Verified with a scripted 8-case test (5 blocked, 3 allowed). It also caught its own test command once.
- **`hooks/format.mjs`:** `.css` added to `EXTS`.
- **`agents/builder-sonnet.md`:**
  - `packages/core` may be edited only when the caller names the path.
  - No repo-wide format and no git operations.
  - Must follow §8.
  - `maxTurns` 25 → 60. Every worker this session hit the old 25 cap, because definitions load at session start; each was resumed with SendMessage.
- **`agents/qa-runner.md`:** strictly sequential, never during Gradle, uses `NODE_PATH`, knows the atlas and the artifact verifier.
- **Other repo changes:**
  - `.gitignore`: added `debug-audit/`, `*.key` and `*.pem`.
  - `scripts/debug-visual-atlas.mjs` is now tracked.
  - The directive is archived at `docs/directives/overhaul-07b-craft-windows-ux-harness.md`.

#### 1.2 Phase A — first-launch wait (2.8 s → 291 ms)

- **Root cause (proven by reading code, confirmed on the emulator):**
  - 07A had already moved the pack pre-warm into `runAfterInteractions`.
  - But `RepositoryProvider` (`store/context.tsx`) withholds the whole tree until `seedOnFirstLaunch` resolves.
  - On a clean install that runs `importBundle(demoBundle())` → `catalogResolver()` → **`await ensureCatalogSeeded(db)`**, i.e. the full 8-pack Ed25519 verify + install, _before_ `setRepo`.
- **Fix:**
  - `store/blueprint-resolver.ts`: `catalogResolver(db, chapters, { awaitSeed?: boolean })`. With `awaitSeed: false`, when every cue is a bundled starter, it returns `starterResolver` without touching the seed. Pack-only cues still wait.
  - Threaded through `importBundleInto` / `NovelRepository.importBundle(bundle, opts)`.
  - `store/demo.ts` passes `{ awaitSeed: false }`.
- **Test:** `store/first-launch-seed.test.ts`. A mocked seed that never settles proves the demo import never calls it, every demo cue is a starter, and a pack-only cue still awaits.

#### 1.3 Phase A — `bespoke-3d` blank plaque (158 → 68 px) and silent 3D failure

- **Root cause:**
  - On `high`, the dice fly on the fixed overlay WebGL stage, and the inline plaque holds only the caption until `land()`.
  - So the card is about 68 px tall for the whole roll.
  - If the GPU never paints, it stays that way until `holdSeconds` plus the roll ends.
- **Fixes (`packages/engines/src/bespoke-3d/`):**
  - `types.ts`: `Running.framed`. `dice/high.ts` and `zippo/high.ts` set it after the first `lease.render()` with `renderer.info.render.calls > 0` and the context not lost.
  - `index.ts`:
    - `WATCHDOG_MS = 1200` on the context clock (pause-aware).
    - If there is no framed run, it stops the run and `land()`s the full settled SVG faces. It also covers a lazy import that never resolves (`Skip` sentinel).
    - Logs `[bespoke-3d] no WebGL frame within 1200 ms, using the settled plaque`. This line was seen in logcat via the new bridge.
  - `styles.ts`: `.kn-e-bespoke-3d{min-height:110px}`. The `on [6, 6]` tail is wrapped in a `__tail` nowrap span, so the pill can't orphan on 360 dp. This was seen on the emulator: "settle / on [6, 6]" wraps as a unit.
- **Tests:** `bespoke-3d-07b.test.ts` covers the trip, no false trip when framed, and the CSS. `batch-d.test.ts` was updated to accept either legitimate fallback (tumble or settled faces) when the real `three` import outlives the watchdog under load. That was a flaky race the watchdog legitimately introduced.

#### 1.4 Phase A (found in this pass) — permanent ANR from three.js on software GL inside Android WebView

- **Symptom (emulator, release APK, Auto tier):** "Kinetic Writer isn't responding", 2 out of 2 times, and it never recovered (the ANR re-fired after Wait).
- **Root cause (proven from `/data/anr` trace):**
  - main → `HardwareRenderer.syncAndDrawFrame` → `DrawFrameTask::drawFrame` waits on the RenderThread.
  - RenderThread → `WebViewFunctor::drawGl` → Trichrome (WebView) GPU work → `glCreateProgram_enc` (emulator host-GL encoder).
  - Android WebView composites through the **host app's** RenderThread, so the WebView's synchronous shader compile blocks the Writer's UI thread. The compile is three.js PMREM / `RoomEnvironment` plus the dice materials, running on SwiftShader.
  - Logcat timeline: loaded `03:53:09` → ANR `03:53:19` → watchdog `03:53:28` (JS starved, so it fired late) → `[stage] WebGL context lost` `03:53:37`.
  - The Light tier showed 0 ANRs, which confirms the hang is WebGL-specific.
  - This code path **predates 07B**.
- **Fix:**
  - New `packages/engines/src/shared/gl-guard.ts` with `createStageContext()`.
  - Inside an Android WebView (`; wv)` UA token) it requests WebGL2 with `failIfMajorPerformanceCaveat: true` and refuses renderers matching `/swiftshader|llvmpipe|softpipe|software rasterizer|android emulator/i`.
  - On refusal it releases the probe context and throws, and the caller lands the 2D plaque.
  - Outside WebViews (desktop, headless Chromium for smoke / critic) it only requires WebGL2, because there the compile runs in Chrome's separate GPU process.
  - `shared/webgl-stage.ts` passes that context to `WebGLRenderer` and caches the refusal so it never re-probes per cue.
- **`scripts/bundle-report.mjs`:** the three.js ownership allowlist (`bespoke-3d|webgl-stage`) also names `gl-guard`. It lands in the same 3D-only chunk, and `webgl-stage.ts` is its only importer. Initial JS is unchanged at 12.0 KB, and three / cannon remain bespoke-3d-only.
- **Tests:** `shared/gl-guard.test.ts` (WebView detection, renderer patterns, refusal and probe release, desktop pass-through, no-WebGL2).
- **Result:** 0 ANRs in 3 fresh-process runs (Auto, Auto replay, Full). The full settled plaque was shown each time.

#### 1.5 Phase A — WebView console bridge, asset guard, vibration, `knShortCxx`, LockGate, dead props

- **Console bridge** (`plugins/android-webview-kotlin.js`):
  - `ERROR` → `Log.e`, `WARNING` → `Log.w` (tag `KnReaderWebView`, with source and line).
  - The first 5 errors per view are forwarded as `kn-native-console-error`, which `KnReaderFrame` passes to `crashReporter.captureException` (local ring unless the user opted in).
  - Parsed in `preview/protocol.ts`.
- **Lazy-chunk asset guard:**
  - Confirmed the directive's suspicion: `verifyKnReaderAssets` only checked chunks referenced by `index.html`, so lazy `bespoke-3d` / `three` / `cannon-es` chunks could ship missing.
  - `android-reader-assets-guard.js` now requires every `apps/reader/dist/assets/**.js` to be present with the same size. It mirrors the `build-preview-assets.mjs` SKIP list (`assets/sandbox-*`), which the first APK attempt exposed as a false positive.
  - `scripts/lib/reader-assets.mjs#listDistChunks` + `checkReaderAssets(…, expectedChunks)` make `verify-android-artifact.mjs` enforce the same rule on built artifacts.
  - Gradle output: `verifyKnReaderAssets: OK (8 referenced, 45 total JS chunks present)`.
- **`KnVibrationModule`** (`plugins/android-vibration.js`, chained from `with-android-release.js`, ProGuard keeps added in `app.json`):
  - `pulseTest()` uses `VibratorManager.defaultVibrator` and `createWaveform([0,55,75,80],[0,255,0,255],-1)`.
    - API 33+: `VibrationAttributes.USAGE_MEDIA`.
    - API 26–32: `AudioAttributes.USAGE_MEDIA`.
    - Below 26: legacy pattern.
  - `getVibrationStatus()` returns `{hasVibrator, ringerMode, hapticEnabled, dnd}`.
  - JS side:
    - `ui/vibration.ts` adds `nativePulse` (native first, `Vibration.vibrate` fallback), `vibrationHint` (noMotor > silent > dnd) and `parseVibrationStatus`.
    - `ui/haptics.ts#readVibrationStatus`.
    - `settings/TestVibrationRow.tsx` names the exact muting reason.
- **`knShortCxx v4`** (`plugins/android-short-cxx.js`):
  - The Windows MAX_PATH CMake block moved into `withProjectBuildGradle`.
  - It applies on Windows only (`os.name`), is idempotent, and keeps the `knShortCxx v4` marker so the PS1 fallback no-ops.
  - Proven indirectly: two full release builds succeeded through `pnpm android:apk`.
- **LockGate boot race** (`security/screen-privacy.ts#gateBlocksCapture`):
  - While `config === undefined`, `covered` was passed as `isLocked`, so every boot set and then cleared `FLAG_SECURE`.
  - Now only a known, enabled Master Lock blocks capture; the opaque cover still hides content while loading.
  - Tested.
- **Dead props:** `moduleEnabled` / `enabledModules` removed from `BlockView`, `UnifiedBlocks`, `ChapterEditor`, `EditorSheets`, `NoteEditor` and the chapter route. They were declared and passed but never read.

#### 1.6 Phase B — DNA, WAAPI, engines, factory

- **DNA** (`packages/core/src/dna/`, authorized):
  - **`resolve.ts`:**
    - Dark `--dna-page-bg` lifted from L 0.095 to **L 0.17** (0.145 high-contrast), with chroma `min(c×0.24, 0.03)` on a hue halfway between the book hue and its neutral.
    - Dark card grounds raised about 0.015–0.025 L so cards stay at least 0.04 L above the page. All 44 APCA/WCAG contrast tests stay green.
    - Light page chroma cap 0.012 → 0.016.
  - **Palettes:**
    - Directive moves: campus 8→246 navy (warmth −0.2, red secondary) · sunlit 12→42 · classified 28→88 manila-olive + red secondary · broadsheet 24→60, C 0.03 · editorial C 0, W 0 · cosmic 168→208 · romance 6→352, C 0.10.
    - **Deviations:**
      - dark-academia went to **H 28, C 0.06, W 0.6 (espresso + brass)**, not H 345. H 345 collided with romance at distance 13.
      - Extra separations were needed once those moved: antique 78→64; mythic 84→96, C 0.15; clinical 188→172, C 0.07, W −0.7; literary 230→205; domestic 224→292 (slate-plaster).
    - Measured minimum pairwise ground+accent RGB distance: **6 → 21**.
  - **Display names** in `*_NAMES` follow the 6.4 table. IDs are unchanged.
- **`shared/stage-glide.ts#glideHeight`:**
  - 300 / 160 / 0 ms with `cubic-bezier(0.22,1,0.36,1)`.
  - Also 0 ms under OS reduced motion.
  - Cancels an in-flight glide on the same stage (rapid taps never stack) and always ends on `height:auto`.
  - Tested (6 tests).
- **`shared/multi-view.ts`:** `readViews` / `readPages` / `readActions` over the existing core `records` field type, so **no core schema change** was needed. Views and pages need at least 2 entries, otherwise single-view.
- **Engines (Worker 1, reviewed):**
  - **frame-hud** (`views.ts`):
    - Tab bar: `tablist`, 44 px tabs, arrow keys, swap inside `glideHeight`.
    - Tap-to-inspect actions: `aria-expanded`.
  - **artifact-doc:**
    - `pages.ts`: pager with Previous / Next and `Page n of N`, en/tr/es via `labels.ts`.
    - `ledger.ts`: `manifest-ledger` and `program-folio`.
  - **telemetry-meter:**
    - `dial.ts`: SVG analog dial with brass bezel and warn threshold tick.
    - `statusLabel` / `steadyLabel` (defaults stay `UNSTABLE` / `STEADY`).
  - **tactile-reveal** (`seals.ts`): `seal` = `wax | manila-string | pressed-vellum | linen-flap`, and the seal break glides.
  - **margin-note:** open and close glide.
  - **audio-bed** (`strips.ts`): waveform for rain, ocean, forest and starship; tape deck for vinyl and barroom.
  - **audio-stinger** (`glyphs.ts`): a per-foley line glyph.
  - **screen-fx:** the `sepia-flash` overlay is now inside the card root with `overflow:hidden; clip-path:inset(0); isolation:isolate`, so it no longer bleeds a band across other cards.
  - **text-alchemy:** `cipher` gets an etched double hairline and an SVG-line rune row, with no font-dependent glyphs.
- **Factory (Worker 2, plus my follow-up):**
  - All 20 `sampleProps` fixes, listed below.
  - New **Gate 3** `sampleMechanicIssues`: fails when `sampleProps[key]` is set and differs from `defaultProps[key]`. Covered by `critic-gates.test.mjs`.
  - **Gate 5** minimum height for `bespoke-3d` raised to 110.
  - Taxonomy adds `manifest-ledger`, `program-folio` and `dial`.
  - About 60 taglines rewritten to plain copy.
  - Packs re-signed with `dev-2026-01`.
  - Follow-up: I folded Worker 2's `starter-overrides.ts` shim back into the engine starters and deleted it. After re-signing, only `pack-mystery-noir` changed (police-dossier now exports its pages), which shows the fold was exact.
  - The 20 fixes:
    - `level-up-chord`, `achievement-chord`: foley → `level-chord`.
    - `dungeon-seep-bed`, `rain-on-tin`: scene → `rain-tin`.
    - `system-annotation-note`: style → `lore-card`.
    - `crt-scanline-glitch`: effect → `crt-scanlines`.
    - `blade-unsheathe`: foley → `unsheathe`.
    - `lore-footnote`: style → `footnote`.
    - `ember-storm`: preset → `embers`.
    - `spirit-lantern-motes`: preset → `fireflies`.
    - `citadel-horn-stinger`: foley → `thunder`.
    - `frost-creep-chill`: effect → `frost-creep`.
    - `falling-lines-poem`: layout → `falling-lines`.
    - `gaslight-rewrite`: mode → `gaslight`.
    - `ash-cinder-drift`: preset → `ash`.
    - `sub-surface-heartbeat`: foley → `heartbeat`.
    - `dual-pov-split`: layout → `dual-pov`.
    - `barroom-hum`: scene → `barroom-hum`.
    - `pov-whisper-note`: style → `pov-whisper`.
    - `cherry-blossom-drift`: preset → `blossoms`.

#### 1.7 Phase C — Writer UX (Workers 3 and 4, reviewed) and my follow-ups

- **Editor:**
  - Blank-page wall removed. An empty chapter or note is a live canvas: placeholder `Write here...`, about 60% window height, autofocused, and the first keystroke keeps the same block id.
  - One docked bar in `FormattingToolbar.tsx`: scrollable formatting, a hairline, pinned `+ Insert` popover (`InsertBar.tsx` → `InsertMenu`: Speaker line / Scene break / Interactive cue) and an Android keyboard-dismiss button.
  - `ToolbarCollapse.tsx` and `ui/use-toolbar-collapse.ts` deleted.
  - `WordPill.tsx` is the only ribbon toggle, and `MetricsRibbon` returns `null` when collapsed. That gives a true 0 dp, proven on the emulator: neither `metrics-ribbon` nor `metrics-customize` is in the hierarchy.
  - `SaveStatus` no longer shows an idle "Saved". I added a zero-size, a11y-hidden `save-status-saved` marker so the QA scripts can wait for saves.
- **Cue Picker:**
  - 3 tabs (`Genres | Effects | Saved`), header `Insert cue · N cues`, a `Packs (N)` pill, persistent `Search cues`.
  - Labeled filter chips.
  - Memoized pure-RN silhouettes for all 14 engines.
  - Eye button opens a preview drawer (see Deviations).
- **Help:** a 3-line `Interactive cues` card plus a `View cue types` sheet.
- **Notes:** borderless `Untitled` title, a kind chip, and a `N links ▾` chip that is hidden at 0 links. The list has `All | Characters | Locations | Lore | Folders` pills, dense rows and one `+ New note` FAB.
- **Library:**
  - `Continue writing` card.
  - 2-column cover grid / list toggle, persisted as `libraryView` in app-settings.
  - One `+ New book` FAB.
- **Chapters:**
  - Flat until `+ Add part`.
  - Accordion headers `Part 1 · 4 ch · 9,420 words` with an inline `+ Ch`.
  - `section.Season` → "Part".
- **Book Studio:** `settings.tsx` tabs `Details | Look`, debounced autosave that flushes on unmount, zero Save buttons. `visual-dna.tsx` redirects to `?tab=look`.
- **Copy:**
  - Table 6.4 applied in en/tr/es, including all 22 DNA titles and subtitles.
  - My follow-ups:
    - Preview status is `Draft preview` / `Saved chapter`, plus `Custom reader` only for a non-bundled reader.
    - Reader footer `End of chapter`.
    - Tier tabs `Auto | Full | Light | Calm`.
    - Mode fallback labels `Standard` / `Interactive`.
    - Test-vibration subtitle.
    - English UI says "cue(s)" instead of "gimmick(s)".
    - 9 unused keys pruned. `legacy.delete` was briefly collateral and was restored.
- **QA scripts:** the writer-shots chain was moved onto the new UI:
  - The docked-bar pass replaces the toolbar-halves pass.
  - The ribbon is checked by presence.
  - Book Studio is reached via `?tab=look`.
  - The help modal is opened and closed with `sheet-close`.
  - Single-part books are checked as flat.
  - The insert popover is closed through a new `insert-backdrop` testID.
  - The Turkish card check accepts word count.

### 2. Contracts & surface deltas

- **Props (all optional, backward compatible):**
  - frame-hud `views[{label,lines(\n),badge?}]` and `actions[{label,reveal}]`.
  - artifact-doc `pages[{heading?,body}]`, and docType `manifest-ledger | program-folio`.
  - telemetry-meter style `dial`, plus `statusLabel` and `steadyLabel`.
  - tactile-reveal `seal`.
- **Engine shared API:** `glideHeight`, `GLIDE_MS`, `GLIDE_EASE`, `readViews`, `readPages`, `readActions`, `createStageContext`, `inAndroidWebView`, `SOFTWARE_GL`. `bespoke-3d` exports `WATCHDOG_MS`. `Running.framed`.
- **Native:**
  - New `NativeModules.KnVibration { pulseTest(): Promise<'vibrated'|'no-vibrator'|'unsupported'>; getVibrationStatus() }`.
  - New native event `kn-native-console-error {message}`.
- **Writer storage / API:**
  - `catalogResolver(…, {awaitSeed})` and `NovelRepository.importBundle(bundle, opts)`.
  - App-settings `libraryView`.
  - Route `novel/[id]/settings?tab=details|look`.
- **testIDs:**
  - Removed: `toolbar-collapse-*`, `toolbar-expand-*`, `tool-addProse`, `tool-addGimmick`, `metrics-collapse`, `settings-visual-dna-row`, `novel-settings-save`, `dna-save*`.
  - Added: `insert-button`, `insert-dialogue`, `insert-scene-break`, `insert-gimmick`, `insert-backdrop`, `save-status-saved`, `studio-tab-*`, `library-view-toggle`, `help-view-cue-types`, `help-cue-types`, `backlinks-toggle`, `note-header`.
- **i18n:**
  - New `{en,tr,es}-editor.ts` holds the editor, picker, help and preview keys.
  - New keys in core and screens: `settings.vibrationNoMotor`, `settings.vibrationSilent`, `settings.vibrationDnd`, `settings.testVibrationSub`, and the library / outline / studio keys.
  - Parity test green.
- **Budgets:** `bundle-report.mjs` hard cap is now 13.0 KB, plus an `@noble` / `.knpack.json` ban.

### 3. Deviations & trade-offs

1. **GL guard (§1.4)** goes beyond the directive's `try/catch` + watchdog. A watchdog cannot help when the stall is _below_ JS, in the WebView GPU thread and the host RenderThread. It is scoped to Android WebView so CI 3D coverage stays real.
2. **dark-academia** is at H 28 espresso, not H 345, because 345 collided with the romance hue (subtitle "Espresso brown, brass highlights"). Six other DNAs needed small moves the directive did not list.
3. **Preview drawer** shows a large RN silhouette plus `Insert`, not a live WebView preview, because a reliable single-cue payload could not be verified without a device.
4. **Growth** has no global Settings row, because `/growth` needs a target. It stays in Book Studio › Details. Trash and Doctor were already Settings rows.
5. **"5 of 11 artifact-docs off the ticket":** only 3 moved. crew-boarding-pass and train-ticket stay genuine tickets.
6. **Ribbon open state** stays in `use-ribbon-collapse` (session), as before. It is not persisted to prefs.
7. **`debug-visual-atlas.mjs`** (962 lines) carries a scoped `eslint-disable max-lines` with its reason, instead of a mid-pass split.
8. **Watchdog tests:** the `batch-d` "lands the scripted faces" test accepts either fallback, because the watchdog can now legitimately win against a slow real `three` import.

### 4. Verification Boundary

- **Proven** (measured this session; command or log named):
  - `pnpm check` 1,528/1,528 · `pnpm build` 12.0 KB, no zod / `@noble` / packs · `factory:critic` 100 + 200 · `smoke` 31✅ / 0 leaks · `smoke-packs` · `smoke-publish` 32✅ · `writer-shots` 177✅ · atlas 0 / 0 (qa-runner logs `%TEMP%\kn07b-qa-*.log`).
  - Release APK via `pnpm android:apk` (twice): Gradle `verifyKnReaderAssets: OK (8 referenced, 45 total)`, `verify-android-artifact` RESULT PASS, 62/62 aligned.
  - Emulator: `[Boot]` timings above; `KnVibration` logcat plus `dumpsys vibrator_manager`; the Settings inline note; ribbon 0 dp; single docked bar; tier labels and `Draft preview` / `End of chapter`; bridge lines (`console warn: [bespoke-3d] no WebGL frame…`, `[stage] WebGL context lost`); the ANR and its trace; 0 ANRs after the GL guard in 3 runs; `adb -e emu kill` with 0 stray processes.
  - First-launch seed decoupling, the LockGate rule, the vibration logic and both plugins' output (unit tests).
- **Inferred / static only:**
  - Which branch the GL guard took on the emulator. Its own `console.warn` line did not appear in logcat; the outcome (no ANR, settled plaque) is proven.
  - The `knShortCxx` plugin as the thing that keeps paths short (the builds passed, but the PS1 marker check would also skip).
  - New engine visuals (dial, seals, ledger, folio, strips, cipher): DOM tests plus atlas renders, with no human visual sign-off per DNA yet.
  - tr/es translation quality.
- **Untested / needs physical handset:**
  - Whether the Author's Android 15 phone (real GPU) renders 3D dice now, or stalls on its first shader compile like the emulator did.
  - Real `USAGE_MEDIA` feel with Touch feedback off, in Silent and in DND (the emulator only exercised the normal ringer).
  - Keyboard docking of the new bar, the keyboard-dismiss button, popover placement above the IME, and focus handover on the first keystroke in an empty canvas.
  - 60 fps scroll of the silhouette list on a mid-range phone.

### 5. Visual & UX self-critique

- **Page grounds:** two pairs still share near-identical page grounds: `hard-scifi-orbital` / `mythic-illuminated` (dark `rgb(20,15,2)`) and `wasteland-salvage` / `sunlit-epistolary` (light `rgb(254,242,235)`). Their cards and accents differ, but the page itself does not.
- **Library:** the `Recent` strip repeats the `Continue writing` card's chapter right below it. With one book, the 2-column grid leaves a lone cover and an empty column, and the default cover is a flat letter "C".
- **Editor bar:** the docked bar's container measures about 81 dp on a gesture-nav phone (48 dp bar plus inset). It looks right, but the formatting strip's first glyph (`»`) reads as a mystery icon.
- **Picker:** the first row's pressed or hover highlight only spans the text column, not the eye and star buttons.
- **Dice plaque on software-GL WebViews:** always shows the settled plaque. That is honest and calm, but those devices never see a tumble on Auto.

### 6. Leftover debt & follow-ups

1. Physical-handset pass on the Author's Android 15 device: 3D dice on a real GPU, vibration in Silent and DND, keyboard and docked bar. If the real GPU also stalls on first compile, move PMREM/`RoomEnvironment` generation off the critical path (prebaked env map or `compileAsync` with `KHR_parallel_shader_compile`).
2. De-duplicate the two remaining page-ground pairs (a resolve-level hue offset, or a per-DNA page hue).
3. Hide the `Recent` strip entry that equals the Continue card.
4. Live single-cue preview inside the cue preview drawer.
5. A `multiline` column type for `records` (core). Today `views.lines` is newline-separated text in a single-line RN field.
6. Split `scripts/debug-visual-atlas.mjs` (962 lines) into capture, compose and report modules.
7. The historical `writer-shots-ov*` / `qa-shots-0*` scripts that are not in the `writer-shots.mjs` chain still reference removed testIDs (`tool-addGimmick` in `qa-shots-05/06/06a`, `settings-visual-dna-row` in `qa-shots-04b`). Retire or update them.
8. Re-sign the packs with `prod-2026-*` before the R2 release (they are `dev-2026-01` here, as before).
