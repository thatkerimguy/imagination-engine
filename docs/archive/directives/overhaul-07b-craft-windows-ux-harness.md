# OVERHAUL-07B: v2 Constitution & Harness, Handset Fixes (3D Dice / Vibration / First-Launch Boot), Visual Atlas Craft Pass, Smooth WAAPI Multi-View Windows & Prose-First Daily-Driver UX

## 1. Objective

Execute the complete consolidation pass validated by our physical Android 15 handset dogfooding and 100% live visual atlas audit (`ddaf80f`):

1. **Phase 0 — `CLAUDE.md` v2 Constitution & `.claude/` Harness Hardening:**
   * Rewrite `CLAUDE.md` to match the real v2 codebase, add the **5 Anti-AI-Slop Editorial Voice Rules**, and install the **Two-Tier Uncapped Handoff Protocol** (removing the artificial line limit on `docs/handoffs/HANDOFF-*.md`).
   * Close security and workflow gaps in `.claude/settings.json`, `.claude/hooks/block-destructive.mjs`, `.claude/hooks/format.mjs`, `.claude/agents/builder-sonnet.md`, and `.claude/agents/qa-runner.md`.
   * Keep `scripts/debug-visual-atlas.mjs` in the repo and add `debug-audit/` to `.gitignore`.

2. **Phase A — Physical Android 15 Handset Reliability & Boot Fixes:**
   * **WebView Console Bridge & `bespoke-3d` Recovery:** Bridge `WebChromeClient.onConsoleMessage` to `KnReaderWebView` in `logcat`, fix the `bespoke-3d` light-mode collapse (`158 px -> 68 px` blank bar in `pack-cyber-scifi-light-high`) and missing real-GPU 3D dice via `try/catch` + `1,200 ms` first-frame watchdog falling back cleanly to the full settled `playDiceLite` SVG plaque, and fix `[6, 6]` pill orphan wrapping.
   * **Android 15 `VibrationAttributes` Native Module:** Add a lightweight Kotlin native module (`KnVibrationModule`) using `VibratorManager` + `VibrationEffect.createWaveform(..., amplitudes=255)` + `VibrationAttributes.USAGE_MEDIA`, plus `getVibrationStatus()` (`hasVibrator`, `ringerMode`, `vibrateOn`) so Settings reports real hardware/OS state.
   * **Background First-Launch Seeding & Self-Healing Build:** Move first-install 8-pack seeding strictly behind Library first paint (`afterInteractions`) so brand-new users see Library in `~300–400 ms` instead of waiting `2.8 s`; move the Windows `MAX_PATH` `knShortCxx v4` Gradle block into an Expo config plugin; audit `LockGate`'s `FLAG_SECURE` boot race and remove dead `moduleEnabled`/`enabledModules` props.

3. **Phase B — Visual Atlas Craft Pass, 20 `sampleProps` Fixes & Smooth WAAPI Multi-View Windows:**
   * **Authorized `packages/core/src/dna/` Update (Explicitly Permitted in `07B`):** Lift dark-mode page backgrounds out of `#000000` crush (`rgb(0..6)`) to calibrated tonal floors (`L = 0.13..0.18`), and separate the 6-way Pink-Cream Light Pile-Up and 3-way Sepia Twin Pile-Up so all 22 DNAs are visually distinct in both Dark and Light modes.
   * **Smooth WAAPI Height-Gliding Multi-View Windows:** Build a shared `glideHeight()` WAAPI helper (`300 ms`, `cubic-bezier(0.22, 1, 0.36, 1)`, `0 ms` on Calm/Reduced tier) that smoothly animates card height so prose below never jumps; wire it into `tactile-reveal`, `margin-note`, and optional declarative `views[]` / `pages[]` / `actions[]` on `frame-hud` (tabbed panels) and `artifact-doc` (multi-page case files).
   * **Engine Craft & Silhouette Upgrades:** Fix `screen-fx` `sepia-memory-fade` horizontal band bleed; add an SVG analog dial gauge for `aneroid-barometer` + per-blueprint threshold badge text (no sci-fi `UNSTABLE` on Historical/Xianxia cards); add 2 distinct envelope/clasp SVGs in `tactile-reveal`; add `manifest-ledger` & `program-folio` layouts in `artifact-doc`; add 3 audio strip treatments in `audio-bed`/`audio-stinger`; add etched border + safe geometric glyph fallback for `rune-cipher-inscription`.
   * **Fix All 20 `sampleProps` Mismatches:** Align all 20 flagged blueprints so `sampleProps` matches `defaultProps`'s core mechanic, enforce it with a new Gate 3 critic rule, and raise Gate 5's `bespoke-3d` min height to `110 px`.

4. **Phase C — Prose-First Daily-Driver UX & Non-AI Editorial Copy Rewrite (`apps/writer/`):**
   * **Prose-First Editor (`1-1-0`):** Remove `"A blank page"` empty-state prompt walls from Standard Chapters and Notes; collapse `FormattingToolbar` + `ToolbarCollapse` + `InsertBar` into **one single docked bottom bar** (`48 dp`, formatting left, `+ Insert` popover + Android keyboard dismiss right); tie the **0 dp collapsible Metrics ribbon** exclusively to the top word-count pill (`118 words ▾`).
   * **3-Tab Cue Picker (`Genres | Effects | Saved`):** Replace the tall 16-tile hub with a compact 3-tab sheet, labeled filter chips, 60 fps pure-RN structural silhouettes (replacing `Aa` squares), and a 1-tap preview drawer before inserting.
   * **Library, Chapters/Seasons, Merged Book Studio, Dense Notes, Compact Help:** Pinned `Continue writing` card + 2-column cover grid/list toggle + single `+ New book` FAB; flat chapters until `+ Add part` (then collapsible accordions); merged auto-saving Book Studio & Settings (zero Save buttons); dense Notes with top kind pills, borderless titles, and quiet collapsible links chip; compact 3-line Help cue summary card.
   * **App-Wide Editorial Copy Rewrite:** Replace Claude-speak across Chrome, Settings, Help, Cue Picker, all 22 Visual DNA names/subtitles, and neutral sample prose (`"Morning light crossed the table and stopped at the margin of her notebook."`), keeping `en`/`tr`/`es` parity tests green.

---

## 2. Operating Constraints & Parallel Execution Plan

* **Branch & Effort:** Confirm `feat/overhaul-07a-handset-reliability-speed` is merged into `main`, run `/clear`, and cut **`feat/overhaul-07b-craft-windows-ux-harness`** off updated `main`. Run main **Opus 5.5** at **Medium** effort.
* **Explicit Scope Permissions:**
  * `packages/core/src/dna/` **IS explicitly authorized** for edits in `07B` (DNA hue/lightness separation + clean titles/subtitles). All other `packages/core/` directories remain frozen unless required for the declarative multi-view cue schema extension.
  * Native Kotlin additions are restricted to our existing Expo config plugins (`android-webview-kotlin.js`, new `android-vibration.js` / `android-short-cxx.js`) — **zero new npm native dependencies** and **zero new `.so` binaries** (`62/62` 16 KB `.so` alignment unchanged).
* **Disjoint Subagent Split (Execute in 2 Clean Waves):**
  * **Main Opus 5.5 (Medium):**
    * **Phase 0:** Rewrite `CLAUDE.md` and harden `.claude/*`.
    * **Phase A:** Kotlin `WebChromeClient` console bridge, `bespoke-3d` recovery + watchdog, `KnVibrationModule`, background first-launch seeding, `knShortCxx v4` config plugin, `LockGate` audit, dead prop cleanup.
    * **Phase B (Core DNA + WAAPI Contract):** `packages/core/src/dna/` recalibration + `packages/engines/src/shared/stage-glide.ts` WAAPI helper + declarative multi-view types.
  * **Wave 1 — 2 Parallel `@builder-sonnet` (Sonnet 5.5 Medium) Workers (after Phase B contracts land):**
    * *Worker 1 (Engines & Silhouettes):* `packages/engines/src/{frame-hud,artifact-doc,tactile-reveal,telemetry-meter,audio-bed,audio-stinger,screen-fx,text-alchemy,margin-note}/` — wire `glideHeight`, multi-view tabs/pages, new silhouettes, `sepia-memory-fade` containment, and engine tests.
    * *Worker 2 (Gimmick Factory 20 `sampleProps` + Gate 3/5 + Blueprint Copy):* `scripts/gimmick-factory/` — fix all 20 `sampleProps` mismatches, add Gate 3 mechanic-parity check & Gate 5 `bespoke-3d >= 110 px` check, clean AI-slop blueprint taglines, re-sign dist packs.
  * **Wave 2 — 2 Parallel `@builder-sonnet` (Sonnet 5.5 Medium) Workers (Writer UX & Copy):**
    * *Worker 3 (Editor Chrome + 3-Tab Cue Picker + Compact Help):* `apps/writer/src/editor/` (prose-first canvas, single docked bar, 0 dp metrics toggle, delete `ToolbarCollapse.tsx`), `apps/writer/src/gimmicks/` (3-tab Cue Picker + RN silhouettes + 1-tap preview), `apps/writer/src/help/` (3-line summary card + modal).
    * *Worker 4 (Library + Chapters/Seasons + Merged Book Studio + Notes + Editorial Copy & i18n):* `apps/writer/src/app/` (Library resume + 2-col grid, flat-until-multi-part Chapters, merged auto-saving Book Studio), `apps/writer/src/notes/` (dense borderless Notes), and `apps/writer/src/i18n/` (clean editorial copy + `en`/`tr`/`es` parity).
  * **Final Verification (`@qa-runner` Haiku — strictly sequential, NEVER during Gradle):** Run `pnpm check`, `pnpm build` + `bundle-report.mjs`, `pnpm factory:critic`, `smoke.mjs`, `smoke-packs.mjs`, `pnpm writer:export`, `writer-shots.mjs`, `smoke-publish.mjs`, and `node scripts/debug-visual-atlas.mjs --with-writer --split-themes`.
  * **Main Opus 5.5 (Android Release & Emulator Gate):** Build APK via **`pnpm android:apk`** (phone-path parity!), run `verify-android-artifact.mjs`, verify on `kn_api36_16k`, capture logcat `[Boot]` + `KnVibrationModule` + `KnReaderWebView` proof, and cleanly kill emulator (`adb -e emu kill`).
* **Hard Architectural Invariants:**
  * Reader initial JS **`<= 13.0 KB gz`** (zero `zod`, `@noble/*`, or `.knpack.json` in `apps/reader/dist`).
  * Source files target `<= 250` lines (hard cap `300`, no artificial micro-splitting); zero `any`; zero ESLint warnings.
  * `debug-audit/` added to `.gitignore`; never commit private keys (`*.knkey`, `*.key`, `*.pem`).

---

## 3. Phase 0 — `CLAUDE.md` v2 Constitution & `.claude/` Harness Hardening

### 3.1 Rewrite `CLAUDE.md` to Match Real v2 Repo
Update `CLAUDE.md` cleanly (replacing obsolete v1 `packages/modules/`, `bl-dice-3d`, commit `0246947`, and `docs/qa/pass-<n>-report.md`):
1. **v2 Architecture Map:** Document `packages/engines/` (14 engines, 4 Physical Archetypes), `packages/core/src/dna/` (22 Book Visual DNAs), `scripts/gimmick-factory/` (8 Ed25519-signed packs / 100 blueprints), `apps/writer/src/gimmicks/`, `apps/reader/`, and `apps/publish-api/`.
2. **Updated §2 ("NEVER BUILD"):** Ban game engines, scripting languages, variables, and branching story graphs — while explicitly allowing **LitRPG diegetic display panels** and **declarative multi-view interactive windows** (tabs, pages, tap-to-inspect states).
3. **Updated §7 Invariants:**
   * `packages/core/` is frozen by default; edit ONLY when explicitly authorized by the active directive (`git diff main -- packages/core`).
   * Reader initial JS `<= 13.0 KB gz`; zero `zod`, `@noble/*`, or `.knpack.json` in `apps/reader/dist`; `three`/`cannon-es` strictly lazy inside `bespoke-3d`.
   * Source files target `<= 250` lines (hard cap `300`; do not shatter cohesive components into micro-files).
   * Android release invariants: API 36, `62/62` 16 KB `.so` alignment, `assets/reader/` Gradle release guard, `allowBackup="false"`, `0` restricted permissions, `pnpm android:apk` parity, and `NODE_PATH="$(npm root -g)"` for global Playwright on Windows.
4. **Add §8 — Editorial Voice Rules (Anti-AI-Slop):**
   * Concrete over poetic (describe what a style/control actually looks like or does).
   * Ban 3-item poetic triplets (`"X, Y and Z"`).
   * Settings subtitles: 3–6 plain words.
   * No self-congratulatory status labels (`"Live · Built-in offline reader · draft"`).
   * Blank means blank (live cursor + quiet placeholder, never an empty-state instruction wall).
5. **Add §9 — Two-Tier Uncapped Handoff Protocol:**
   * **NO line limit** on `docs/handoffs/HANDOFF-<id>.md`.
   * **Tier 1 (Decision Header, `<= 25` lines):** Branch & base SHA, Overall Verdict, Diff Footprint, Key Measured Numbers, Attached Artifacts.
   * **Tier 2 (Uncapped Deep Technical Record):** (1) Root Causes & Mechanical Changes (file + symbol), (2) Contracts & Surface Deltas, (3) Deviations & Trade-offs, (4) Mandatory **Verification Boundary** (`Proven` vs. `Inferred / Static Only` vs. `Untested / Needs Physical Handset`), (5) Visual & UX Self-Critique, (6) Leftover Debt & Follow-Ups.
   * **Anti-Noise Rule:** Never paste raw terminal logs (`<= 10` lines for failure traces; full logs in `%TEMP%`).

### 3.2 Harden `.claude/` Files
* **`.claude/settings.json`:** Add `Read` and `Edit` deny rules for `**/*.knkey`, `**/*.key`, `**/*.pem`, and `**/*prod-2026*`.
* **`.claude/hooks/block-destructive.mjs`:** Block `git reset --hard`, `git clean -fd`, `wrangler deploy`, `wrangler r2 object put`, and `upload-r2.mjs --apply`.
* **`.claude/hooks/format.mjs`:** Add `.css` to `EXTS`.
* **`.claude/agents/builder-sonnet.md`:** Allow `packages/core/` edits only when explicitly named by the caller; ban repo-wide `pnpm format` (hook already formats edited files); enforce `CLAUDE.md` Editorial Voice rules.
* **`.claude/agents/qa-runner.md`:** Never run Vitest concurrently with Gradle; pass `NODE_PATH="$(npm root -g)"` on Windows; include `scripts/debug-visual-atlas.mjs` and `scripts/verify-android-artifact.mjs`.

---

## 4. Phase A — Handset Reliability & Boot Fixes (Main Opus)

### 4.1 WebView Console Bridge & `bespoke-3d` Recovery
1. **Kotlin Console Bridge (`apps/writer/plugins/android-webview-kotlin.js`):**
   * Attach a `WebChromeClient` overriding `onConsoleMessage(cm: ConsoleMessage)` that logs `ERROR` and `WARNING` messages to Android `logcat` under tag `KnReaderWebView` (with sourceId + lineNumber) and forwards `ERROR` messages into JS error telemetry when relevant so WebGL/chunk failures are never silent on real handsets.
2. **Fix `bespoke-3d` Collapse & 3D Dice Failure (`packages/engines/src/bespoke-3d/`):**
   * Audit why `dice-throw-3d` collapsed from `158 px` (dark) to `68 px` (light) in `pack-cyber-scifi-light-high` and why 3D dice didn't appear on Android 15:
     * Verify dynamic import resolution (`import('./high')` / `three` / `cannon-es`) under `https://appassets.androidplatform.net/reader/` and confirm `verifyKnReaderAssets` verifies **all** JS chunks in `apps/reader/dist/assets/` (not just those statically in `<script>` of `index.html`, since lazy `bespoke-3d` chunks are imported dynamically!).
     * Wrap `high.ts` WebGL/Three.js creation in strict `try/catch` **plus** a `1,200 ms` first-frame watchdog (if no non-zero WebGL frame renders or context is lost/unavailable, immediately tear down the canvas and render the full settled `playDiceLite` SVG plaque).
     * Keep `[6, 6]` / `[1, 1]` inline with `white-space: nowrap` so it never orphans awkwardly on 360 dp phones.
     * Raise Gate 5 minimum height check for `bespoke-3d` cards from `36 px` to `110 px`.

### 4.2 Android 15 `VibrationAttributes` Native Module
* Create `apps/writer/plugins/android-vibration.js` (wired in `app.json` / `with-android-polish.js`) emitting a clean ~50-line Kotlin TurboModule / NativeModule `KnVibrationModule`:
  * `pulseTest()`: on API 33+, calls `VibratorManager.defaultVibrator.vibrate(VibrationEffect.createWaveform(longArrayOf(0, 55, 75, 80), intArrayOf(0, 255, 0, 255), -1), VibrationAttributes.Builder().setUsage(VibrationAttributes.USAGE_MEDIA).build())`. Falls back cleanly to `AudioAttributes.USAGE_MEDIA` on API 26–32.
  * `getVibrationStatus()`: returns `{ hasVibrator, ringerMode, hapticEnabled }` so Settings can tell the user accurately if the phone has no vibrator or is in Silent/DND mode.
* Wire `apps/writer/src/ui/haptics.ts#triggerTestVibration` to prefer `NativeModules.KnVibration?.pulseTest()` on Android before falling back to `Vibration.vibrate(...)`.

### 4.3 Background First-Launch Seeding, `knShortCxx v4` Plugin & Cleanups
* **True Post-Paint First-Launch Seeding (`apps/writer/src/app/_layout.tsx` & `db/`):** Do NOT block `dbOpened` / Library first paint on the `2.16 s` first-install 8-pack seed. Open SQLite and render Library immediately (`firstPaint < 400 ms` even on clean install), then kick off `ensureCatalogSeeded(db)` inside `afterInteractions`. If the user opens Insert Cue before seeding finishes, `useCatalog` awaits the shared in-flight promise cleanly.
* **`knShortCxx v4` Expo Config Plugin (`apps/writer/plugins/android-short-cxx.js`):** Port the Windows `MAX_PATH` Sentry CMake workaround from `scripts/build-android-apk.ps1` into an Expo `withProjectBuildGradle` plugin so `pnpm android:prebuild && gradlew` never fails on Windows.
* **Small Cleanups from `07A`:** Verify `LockGate` never flashes `FLAG_SECURE` while `config === undefined` when Master Lock is off; remove now-unused `moduleEnabled` / `enabledModules` props threaded through `ChapterEditor`, `UnifiedBlocks`, and `BlockView`.

---

## 5. Phase B — Visual Atlas Craft Pass, 20 `sampleProps` Fixes & WAAPI Multi-View Windows

### 5.1 DNA Palette Recalibration (`packages/core/src/dna/`)
Fix the 3 systemic visual defects proved by `01-master-all-22-dnas.jpg` and `report.json`:
1. **Lift Dark-Mode Background Crush (`packages/core/src/dna/resolve.ts`):** Stop crushing all 22 dark page grounds to `rgb(0..6)` (`#000000`). Introduce a calibrated dark lightness floor (`L = 0.13..0.18` with subtle per-DNA chroma tint) so dark pages actually express their DNA hue while keeping all 44 APCA/WCAG contrast tests green.
2. **Break the 6-Way Pink-Cream Light Pile-Up & 3-Way Sepia Twin Pile-Up:**
   * `campus-archive`: move from `H=8` rose to classic library navy (`H=248`) with faint red rule.
   * `sunlit-epistolary`: move from `H=12` rose to warm sunlit apricot-linen (`H=42`).
   * `classified-dossier`: move from `H=28` to manila-olive (`H=88` ground + red stamp secondary).
   * `broadsheet-press`: shift to cool archival newsprint (`H=60, C=0.03`).
   * `dark-academia`: separate from `antique-parchment` (`H=78`) by shifting to deep espresso/oxblood (`H=345`, darker card ground) or forest-brass (`H=140`).
   * `editorial-minimal`: true achromatic ink-on-white (`C=0.00, W=0.0`) so `literary-folio` owns cool-slate cream.
   * `cosmic-eldritch`: move from `H=168` to deep abyssal teal-violet (`H=208`) away from `xianxia-jade` (`H=162`).
   * `contemporary-romance`: shift to warm blush-plum (`H=352`) with softer rose-cream surface.

### 5.2 Smooth WAAPI Height-Gliding Multi-View Windows (`packages/engines/`)
1. **Shared Helper (`packages/engines/src/shared/stage-glide.ts`):**
   ```ts
   export function glideHeight(
     stage: HTMLElement,
     mutate: () => void,
     tier: 'high' | 'lite' | 'reduced',
   ): void {
     const dur = tier === 'reduced' ? 0 : tier === 'lite' ? 160 : 300;
     if (!dur || typeof stage.animate !== 'function') {
       mutate();
       return;
     }
     const startH = stage.getBoundingClientRect().height;
     stage.style.height = `${startH}px`;
     stage.style.overflow = 'hidden';
     mutate();
     stage.style.height = 'auto';
     const endH = stage.getBoundingClientRect().height;
     if (Math.abs(endH - startH) < 1) {
       stage.style.height = '';
       stage.style.overflow = '';
       return;
     }
     const anim = stage.animate(
       [{ height: `${startH}px` }, { height: `${endH}px` }],
       { duration: dur, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
     );
     anim.onfinish = () => {
       stage.style.height = '';
       stage.style.overflow = '';
     };
   }
   ```
2. **Wire Smooth Height Glide & Declarative Multi-View State:**
   * **`tactile-reveal` & `margin-note`:** Wrap state expansion/collapse in `glideHeight(...)` so breaking a seal or opening a footnote smoothly glides prose below instead of snapping.
   * **Declarative Multi-View Tabs (`frame-hud`):** Support optional `views?: Array<{ label: string; lines: string[]; badge?: string }>` in props; when present, render a clean tab bar that swaps view content inside `glideHeight(...)`.
   * **Declarative Multi-Page Documents (`artifact-doc`):** Support optional `pages?: Array<{ heading?: string; body: string }>` with `Previous` / `Next` (`Page 1 of N`) controls wrapped in `glideHeight(...)`.
   * Keep all existing single-view blueprints 100% backward compatible.

### 5.3 Engine Visual Craft & Silhouette Upgrades (`packages/engines/`)
* **`screen-fx` (`sepia-memory-fade` bleed fix):** Contain the tint/vignette overlay strictly within its stage or active scroll lifecycle so it never bleeds a horizontal band across unrelated cards in `pack-historical-epistolary`.
* **`telemetry-meter`:** Add an SVG **analog dial gauge** variant (`style: 'dial'`) for `aneroid-barometer`, and add an optional `statusLabel` prop so blueprints set diegetic words (`FALLING`, `STRAINED`, `LEADING`) instead of a hardcoded sci-fi `UNSTABLE` badge.
* **`tactile-reveal`:** Add 2 distinct physical seal/envelope SVGs (`manila-string` for `sealed-manuscript-envelope` / dossiers, `pressed-vellum` for `pressed-flower-seal` / `linen-envelope-flap`) so 4 blueprints don't share one triangular wax envelope, and give `linen-envelope-flap` a proper folded linen silhouette instead of a flat blank box.
* **`artifact-doc`:** Add `manifest-ledger` (tabular rows for `ship-manifest-1912`, `water-ration-chit`) and `program-folio` (centered folded program for `exhibition-program`) so 5 of 11 blueprints don't reuse the punched ticket.
* **`audio-bed` & `audio-stinger`:** Add 3 clean visual treatments (`waveform` bar, `tape-deck` badge for `lo-fi-vinyl-bed`/`barroom-hum`, and `acoustic-glyph` divider for stingers) so 13 audio cues don't look identical.
* **`text-alchemy`:** Give `rune-cipher-inscription` an etched hairline frame and safe geometric glyph fallback so it never renders as plain unstyled text or missing-font boxes on Android.

### 5.4 Fix All 20 `sampleProps` Mechanic Mismatches & Gate 3 Lock
Fix every blueprint flagged in `report.json` so `sampleProps` matches `defaultProps` on its primary mechanic key (`foley`, `scene`, `preset`, `effect`, `style`, `layout`, `mode`):
* `pack-litrpg-system`: `level-up-chord`, `achievement-chord`, `dungeon-seep-bed`, `system-annotation-note`
* `pack-cyber-scifi`: `crt-scanline-glitch`, `rain-on-tin`
* `pack-fantasy-myth`: `blade-unsheathe`, `lore-footnote`, `ember-storm`, `spirit-lantern-motes`, `citadel-horn-stinger`
* `pack-horror-thriller`: `frost-creep-chill`, `falling-lines-poem`, `gaslight-rewrite`, `ash-cinder-drift`, `sub-surface-heartbeat`
* `pack-mystery-noir`: `dual-pov-split`, `barroom-hum`
* `pack-romance-cozy`: `pov-whisper-note`, `cherry-blossom-drift`

Add a Gate 3 critic check in `scripts/gimmick-factory/` that **fails** any blueprint whose `sampleProps[variantKey] !== defaultProps[variantKey]`, and re-sign all 8 dist packs (`pnpm factory:sign && pnpm factory:verify && pnpm factory:critic`).

---

## 6. Phase C — Prose-First Daily-Driver UX & Editorial Copy Rewrite (`apps/writer/`)

### 6.1 Prose-First Editor (`1-1-0` Architecture)
* **No Blank-Page Block Wall:** Remove `"A blank page / Use the toolbar below..."` from Standard Chapters and Notes. Opening any empty Note or Chapter immediately renders an active, full-height borderless writing canvas with quiet placeholder `Write here...` (`tap anywhere to focus`). Speaker/dialogue blocks, scene breaks, and cues live strictly as optional QoL items inside `+ Insert`.
* **Single Docked Bottom Toolbar:** Delete `ToolbarCollapse.tsx` and eliminate competing dual open/close toggles between `FormattingToolbar.tsx` and `InsertBar.tsx`. Ship **one docked 48 dp bar**: scrollable formatting (`B`, `I`, `U`, `S`, `H`, quote, `@mention`) on the left, subtle vertical hairline divider, and pinned `+ Insert` popover (`Speaker line`, `Scene break`, `Interactive cue`) + Android keyboard dismiss button on the right.
* **True `0 dp` Collapsible Metrics Ribbon:** Remove the standalone left chevron from `MetricsRibbon.tsx`. Make the top bar's word-count pill (`118 words ▾`) the sole toggle: **collapsed = `0 dp` height** (both stats and the customize button vanish completely, reclaiming `~48 dp`).

### 6.2 3-Tab Cue Picker (`Genres | Effects | Saved`)
* Replace the tall 16-tile scrollable Hub (`CatalogHub.tsx`) with a crisp **3-tab segmented sheet** (`Genres` | `Effects` | `Saved`), compact header (`Insert cue · 100 cues`), `Packs (8)` pill in the header, and persistent search bar (`Search cues`).
* Use **labeled filter pills** (icon + short word; never mystery icon-only pills).
* Replace generic `Aa` row squares in `BlueprintCard.tsx` with **60 fps pure-RN geometric silhouettes** (header bar for panels, folder/flap for documents/seals, staggered lanes for chats, bars/dial for meters, waveform for audio — zero WebViews in the list) plus an eye icon opening a **1-tap preview drawer** before inserting.

### 6.3 Library, Chapters/Seasons, Merged Book Studio, Dense Notes & Compact Help
* **Library Home:** Pin a 1-tap **`Continue writing`** resume card at the top, render books in a clean **2-column cover grid** (with a compact list toggle), consolidate creation into one `+ New book` FAB, and move secondary utilities (*Writing Growth*, *Trash*, *Document Doctor*) cleanly under Settings.
* **Flat-Until-Multi-Part Chapters & Merged Book Studio:** Default single-season books to a **flat chapter list** (hide the `"Season 1"` wrapper until the author taps `+ Add part`). Multi-part books use collapsible accordion headers (`Part 1 · 4 ch · 9,420 words` + inline `+ Ch`). Merge `novel/[novelId]/settings.tsx` and `visual-dna.tsx` into one tabbed **Book Studio** with instant auto-save (zero Save buttons).
* **Dense Borderless Notes:** Top filter pills (`All`, `Characters`, `Locations`, `Lore`, `Folders`), dense rows, single `+ New note` FAB. Inside a Note: borderless title (`Untitled`), inline entity-kind chip, and quiet collapsible `N links ▾` header chip (hidden when `0` links).
* **Compact Help Guide:** Collapse `GimmickGuideSection.tsx` into one 3-line summary card (`Interactive cues`) + `View cue types` modal button so Formatting, Backups, EPUB 3, and Legal sit above the fold.

### 6.4 Approved Editorial Copy Table (Eliminating Claude-Speak)
Apply these exact English strings (and sync `tr`/`es` keys so `i18n-parity.test.ts` stays 100% green):

| Surface | Exact Clean Copy |
| --- | --- |
| Empty chapter / note placeholder | `Write here...` (no empty-state block wall) |
| Untitled note | `Untitled` |
| Editor word pill | `118 words` (with chevron `▾`; no idle `"Saved"` noise) |
| Preview status / footer | `Draft preview` · `End of chapter` |
| Preview tier tabs | `Auto` \| `Full` \| `Light` \| `Calm` |
| Workspace modes & subtitle | `Standard` / `Interactive` · `Default for new books` |
| Settings subtitles | Appearance: `Fonts, type size, and page width` · Language: `App language` · Haptics: `Touch feedback on controls` · Test vibration: `Send a short test pulse` / `Pulse sent. Nothing felt? Check system vibration or Do Not Disturb.` · Backups: `Manual backups, restore, and auto-sync` · Trash: `Kept for 30 days before permanent removal` |
| Cue Picker | `Insert cue` · `100 cues` · `Search cues` · `Cue packs` |
| 6 Effect Families | `Panels` (`Status screens, alerts, notices`) · `Documents` (`Files, letters, sealed notes`) · `Messages` (`Texts, radio logs, transcripts`) · `Text & Notes` (`Redactions, footnotes, split POV`) · `Meters & Mood` (`Gauges, weather, lighting`) · `Audio & Props` (`Ambience, sound cues, dice, coins`) |
| Help compact card | `Interactive cues` — `Add styled panels, documents, sound, and motion to chapters. Every cue exports cleanly to print and e-books.` · Button: `View cue types` |
| Legacy v1 card | `Outdated cue format. Remove and re-add from Insert.` |
| DNA Live Preview sample prose | `Morning light crossed the table and stopped at the margin of her notebook.` |
| 22 Book Visual DNA Titles & Subtitles | **Noir Slate** (`Deep charcoal, cyan accents, editorial serif`) · **System HUD** (`Dark navy panels, crisp blue telemetry, clean sans`) · **Parchment** (`Warm ivory paper, sepia ink, classic serif`) · **Case File** (`Manila folder tones, red stamps, typewriter mono`) · **Clean Print** (`Neutral paper, understated rules, book serif`) · **Night Folio** (`Midnight indigo, muted gold accents, classical serif`) · **Abyssal** (`Near-black ground, pale seafoam lines, double borders`) · **Jade Scroll** (`Rice-paper tint, jade green seals, classical serif`) · **Herbarium** (`Sage green, soft cream stock, rounded corners`) · **Orbital** (`Cold alloy slate, amber readouts, chamfered corners`) · **Salvage** (`Oxidized rust, stencil headers, riveted frames`) · **Archive** (`Espresso brown, brass highlights, bookplate borders`) · **Blush Edition** (`Warm rose tint, soft contrast, modern serif`) · **Illuminated** (`Deep vellum, gilded borders, formal display serif`) · **Literary** (`Uncoated cream stock, graphite ink, open margins`) · **Stationery** (`Warm linen paper, terracotta ink, postmark accents`) · **Broadsheet** (`Newsprint stock, bold serif headlines, crop marks`) · **Clinical** (`Sterile white grid, teal rule header, tabular mono`) · **Chronicle** (`Aged linen, burgundy ink, framed title plates`) · **Field Notes** (`Olive-tinted graph paper, slab serif, compass marks`) · **Quiet Room** (`Muted plaster tones, slate ink, hairline breaks`) · **Library Card** (`Index-card cream, navy rulings, punch-hole details`) |

*(Keep internal DNA IDs unchanged in SQLite/JSON so existing saved books never break; only display titles, subtitles, and palette tokens update.)*

---

## 7. Verification, Live Atlas & Android Gate

1. **Automated Suite (`@qa-runner`, sequential — never concurrent with Gradle):**
   * `pnpm check` (`tsc` ×3, ESLint `0` warnings, all Vitest suites including `i18n-parity.test.ts`, new `stage-glide` tests, `KnVibration` tests, `0 dp` metrics collapse tests).
   * `pnpm build && node scripts/bundle-report.mjs` (reader initial JS `<= 13.0 KB gz`, zero `zod`/`@noble`/packs).
   * `pnpm factory:critic` (`100/100` static including new Gate 3 `sampleProps` check + `200/200` Gate 5 renders including `bespoke-3d >= 110 px`, `0` issues).
   * `smoke.mjs`, `smoke-packs.mjs`, `pnpm writer:export`, `writer-shots.mjs`, `smoke-publish.mjs` (`0` console/page errors; pass `NODE_PATH="$(npm root -g)"`).
2. **100% Live Visual Atlas Capture:**
   * Run `node scripts/debug-visual-atlas.mjs --with-writer --split-themes` and verify `report.json` shows **`0` DOM warnings** and **`0` `sampleProps` mismatches** across all 22 DNAs, all 100 blueprints (dark + light), and live Writer screens.
3. **Android Release Build (`pnpm android:apk` Parity) & Emulator Verification (`kn_api36_16k`):**
   * Unset `SENTRY_*`; build release artifacts via **`pnpm android:apk`** (proving the phone-install path and `android-short-cxx.js` config plugin work end-to-end).
   * Run `verify-android-artifact.mjs`: assert **62/62** `.so` `0x4000` alignment + `assets/reader/index.html` + all lazy JS chunks present.
   * On `kn_api36_16k`: verify clean-install `firstPaint` no longer waits for the 2.2 s pack seed; verify warm-DB relaunch `TotalTime` + `[Boot]` logs; verify `KnVibrationModule` (`dumpsys vibrator_manager` with `USAGE_MEDIA`); verify `KnReaderWebView` console bridge + `bespoke-3d` plaque (no blank 68 px bar); verify `0 dp` collapsed metrics, single bottom bar, and 3-tab Cue Picker.
   * Cleanly kill emulator (`adb -e emu kill`) and confirm `0` stray processes remain.
4. **Handoff (`docs/handoffs/HANDOFF-OVERHAUL-07B.md`):**
   * Follow the **new Two-Tier Uncapped Handoff Protocol** in `CLAUDE.md` (no line cap — full root-cause depth, exact contracts, Verification Boundary `Proven / Inferred / Untested`, Visual Self-Critique, and attach the new `debug-audit/canvases/*.jpg` + `debug-audit/report.json`).
   * Commit cleanly on `feat/overhaul-07b-craft-windows-ux-harness` (never commit `apps/writer/android/`, `debug-audit/`, `qa-shots-*`, or any private key).