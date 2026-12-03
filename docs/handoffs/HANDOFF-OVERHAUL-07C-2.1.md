# HANDOFF — OVERHAUL-07C-2.1 (Polish: Seamless Tiles, Cue Queue, Live Effect Preview, Smart Preview, Line Above, Picker Jitter, Toolbar Faces, Linux APK)

## Tier 1 — Decision Header

- **Branch / Base:** `feat/overhaul-07c2-1-polish` (base `main` @ `f59f172`; this commit = `HEAD`).
- **Verdict:** **Blocked** on handset QA findings: 2.2 live effect preview does not render on device; 3.1 adds an unwanted gap above every card; 3.3 highlight/strike faces undersized and Highlight inserts literal `==`. See **Tier 2 §7** (not fixed in this run, by author's instruction).
- **Diff Footprint (vs `main`):** 39 files (38 code/test/script + this handoff), `+1,828 / -295` code lines. Locked `packages/core` contracts (`schema.ts`, `guard/`, `dna/types.ts`, `dna/resolve.ts`): **0 bytes**; `packages/core` overall: **0 files**.
- **Measured Gates (CachyOS Linux, run strictly sequentially):**
  - `pnpm check`: `tsc` ×3 + `eslint . --max-warnings 0` + `vitest run` → **158/158 files, 1,543/1,543 tests** PASS.
  - `pnpm build` + `node scripts/bundle-report.mjs`: Reader initial JS **8.3 KB gz** (target 10.0 / cap 13.0); `three`/`cannon-es` only in `bespoke-3d` lazy `high`; **0** `zod`/`@noble`/`.knpack.json`.
  - `pnpm factory:critic:static`: **34/34** blueprints in 8 packs, 0 failing · `pnpm factory:verify`: **8/8** packs Ed25519 + sha256, audio provenance OK.
  - `node scripts/smoke.mjs`: **42/42** v2 engine×tier leak checks clean, bespoke-3d "No leaks after 3 runs", **0** console errors.
  - `pnpm writer:export` + `node scripts/writer-shots.mjs`: all assertions PASS, **0** console errors (run without `--shots`; no PNGs).
  - Universal Release APK via new `scripts/build-android-apk.sh` (`SENTRY_*` unset): BUILD SUCCESSFUL (37m11s cold), **120 MB** all ABIs; `verify-android-artifact.mjs` → **62/62** 64-bit `.so` at 16 KB, 62 skipped (32-bit), offline reader assets PASS (`index.html` + 55 JS chunks), `RESULT: PASS`.
- **Artifacts:** `handoff-out/` (via `pnpm handoff:packet`), `debug-audit/` (via `debug-visual-atlas.mjs --with-writer`).

---

## Tier 2 — Deep Technical Record

### 1. Root Causes & Mechanical Changes

#### Slice 1 — Reader & Engines

- **1.1 Toroidal seamless surface tiles** — `packages/engines/src/shared/surface-tiles-draw.ts` (`WRAP9`, `wrap9`, `grid`), `surface-tiles.ts` (parchment gradient inside the wrap loop, normalized `crt-glass`/`newsprint`, `paintMaterialTile`). Root cause: motifs crossing the tile edge were drawn once and clipped, leaving visible seams; now every motif is drawn at the 9 wrapped offsets.
- **1.2 Editor's Footnote (`margin-note`)** — `packages/engines/src/margin-note/styles.ts`: removed negative horizontal margins (horizontal overflow), centered 44×44 `::after` touch target, 32×32 circular close, `min-height: 40px` callout.
- **1.3 Three-class cue queue** — `apps/reader/src/reading/cue-class.ts` (new: classifies cues as inline / beat / ambient), `apps/reader/src/reading/pacing.ts` (`BEAT_CAP_MS = 5000`, `BREATHE_PAUSE_MS = 250`, tap-to-advance escape hatch), `apps/reader/src/views/reading.ts` (`engineOf` wired into the `Pacer`).

#### Slice 2 — Writer cue editing

- **2.1 "Move down deletes line" across all 34 effects** — `apps/writer/src/gimmicks/row-ops.ts` (pure `moveRow`/`removeRow`/`addRow`), `RowHead.tsx` (row header extracted), `form-records.tsx`; `apps/writer/src/ui/inline-slop.ts` + `IconBtn.tsx` (hitSlop no longer overlaps the adjacent Delete button — the root cause: the Move-down button's 48 dp slop overlapped Delete's box, so taps landed on Delete).
- **2.2 Real live effect preview**
  - `apps/writer/src/gimmicks/cue-preview-doc.ts` (new, pure): `cuePreviewPacket()` builds a 1-season/1-chapter/1-block `PreviewLoadMessage` + `dnaMessage` with the author's props or `sampleProps`.
  - `CueLivePreview.android.tsx` (new): one `KnReaderFrame` (offline split-chunk reader); silhouette cover while booting, silhouette fallback on load/render error; Replay re-sends the doc, or remounts the frame after a failure. Fixed TS2551 (`absoluteFillObject` → `absoluteFill`) and removed the unused `eslint-disable` line.
  - `CueLivePreview.tsx` (new): web/default silhouette only (zero WebView).
  - `CuePreviewDrawer.tsx`: new `props?` / `theme?` props, Replay `IconBtn` (`rotate-ccw`, `testID="cue-preview-replay"`) in the header; `<CueLivePreview>` is rendered only while `blueprint !== null` → closing unmounts the WebView + any WebGL stage. Picker list cards never mount a WebView (only the drawer does).
  - `CueSheet.tsx`: `previewOpen: boolean` → `previewProps` snapshot (`latest.current ?? block.props`) taken on open, passed with `theme`.
  - `apps/writer/src/ui/Sheet.tsx`: optional `headerAction?: ReactNode` before the × close.
- **2.3 Smart Preview from here / from start**
  - `apps/writer/src/editor/line-above.ts` (new, pure): `previewStartId(blocks, selectedId)` → selected id only when its index > 0.
  - `ChapterEditor.tsx`: tap Preview → `previewStartId`; passes `onPreviewFromHere` (undefined when nothing past block 0 is selected) and `onPreviewFromStart`.
  - `PreviewSplit.tsx` (new): `PreviewSplit` = pill (tap = smart start, long-press = popover) + compact ▾ caret (`preview-caret`), reusing `PopoverMenu`; rows `preview-from-here` (disabled without a target) / `preview-from-start`. `PreviewStartPill` = dismissible "Previewing from selected block · Restart from start".
  - `EditorChrome.tsx`: 269 → 246 lines; old pill replaced by `<PreviewSplit>`.
  - `apps/writer/src/app/preview.tsx`: shows `PreviewStartPill` when the `block` param is set (not while recording); Restart clears the saved position, bumps the session and `router.setParams({ block: '' })` → `usePreviewPayload` resolves `''` to no start → reload from block 0.
  - Already threaded before this task (no change needed): `onPreview` → `routes.preview` → `block` param → `usePreviewPayload` → `PreviewLoadMessage.startBlockId` → reader `view.ts` → `mountChapter` → `Pacer` restore.
- **3.1 Start a new line above gimmick cards**
  - `line-above.ts`: `insertBlockAt(chapter, index, block)` (clamped) and `needsLineAbove(segments, idx)`.
  - `UnifiedBlocks.tsx`: optional `onInsertProseAt(index)`; inline borderless 20 dp `InsertAbove` strip (`hitSlop` 12 top/bottom, `testID="insert-above-<id>"`) above any non-prose segment that is first or has no prose run directly above.
  - `ChapterEditor.tsx`: `insertProseAt` = `createBlock('prose')` + `insertBlockAt` + `a.focusAfter(id, {0,0})`.
  - `BlockStrip.tsx`: exports `LineAboveContext`; selected non-prose card shows a "Line above" action (`corner-left-up`, `testID="line-above-<id>"`).
- **3.2 Story Effect Picker jitter** — `CatalogSheet.tsx` 257 → 241: body switch extracted to `CatalogBody.tsx` (new, 59L) where `CatalogHub` stays mounted under a `display: 'none'` wrapper on sub-pages/search (same pattern as `pager-shell.tsx`); `onPick` held in a ref so `insert` is stable; `listProps` memoized over `[dna, look, insert, toggleFavorite]`. `BlueprintCard.tsx` was already `memo`; props are now ref-stable so memo takes effect.
- **3.3 Unified toolbar faces** — `toolbar-faces.ts` (`Face` = `{icon} | {mark} | {text, badge?}`), `ToolbarFace.tsx` (new, 86L: every face in one 24×20 box for shared vertical centering), `FormattingToolbar.tsx`. Feather icons at 18 px (2 px stroke); strike = bold "S" + 1.75 px line; highlight = bold "A" on a `warm`-tinted pill (55% alpha) replacing `edit-2`; text colour = "A" + 2.5 px `accent` bar; heading = "H" off / "H1"·"H2"·"H3" when active; separator `—` → Feather `minus`.
- **Linux APK** — `scripts/build-android-apk.sh` (new): mirrors `build-android-apk.ps1` without the Windows `knShortCxx` MAX_PATH block, tool installers, or the debug variant. Unsets all `SENTRY_*`; defaults `JAVA_HOME=/usr/lib/jvm/java-17-openjdk`, `ANDROID_HOME=$HOME/Android/Sdk`; `build:preview-bundle` → `expo prebuild --platform android --clean` → `build:preview-assets` → `local.properties` → signing block → `./gradlew assembleRelease --no-daemon` → `apps/writer/dist/kinetic-writer.apk`. Flags: `--abi`, `--skip-prebuild`, `--install`. **Safety fix during review:** refuses to run when only one of `local-release.jks` / `.properties` exists (the first draft deleted and regenerated the keystore, which would orphan installed builds).

### 2. Contracts & Surface Deltas

- **Props:** `SheetProps.headerAction?`; `CuePreviewDrawerProps.props?`, `.theme?`; `CueLivePreviewProps` (new); `EditorTopBar` `onPreviewFromHere?`, `onPreviewFromStart?`; `UnifiedBlocksProps.onInsertProseAt?`.
- **i18n (English only; `tr-*`/`es-*` stay `Partial<Record<…>>`):** `en-gimmicks.ts` `cue.replay`, `cue.previewLoading`; `en-editor.ts` `preview.fromHere`, `preview.fromStart`, `preview.options`, `preview.fromSelected`, `preview.restartFromStart`, `blocks.lineAbove`, `blocks.insertAbove`.
- **Routes:** none new; `preview` reuses the existing `block` param.
- **Schemas / SQLite / reader protocol:** unchanged.
- **testIDs (new):** `cue-live-preview`, `cue-live-preview-loading`, `cue-preview-replay`, `preview-caret`, `preview-from-here`, `preview-from-start`, `insert-above-<id>`, `line-above-<id>`.

### 3. Deviations & Trade-offs

- **Cue preview theme does not follow the Writer theme.** `cuePreviewPacket().theme` is computed but never sent: the reader host protocol has no theme message, and the Reader WebView resolves `data-theme` from its own `book` pref → `prefers-color-scheme` (`apps/reader/src/prefs.ts#applyPrefs`). It matches only while the Writer follows the system scheme. A fix needs a `theme` host-control message in `apps/reader/src/preview/protocol.ts` + `view.ts` (outside this task's file list).
- **`windowSize={7}`, not 5:** the Catalog `FlatList` lives in `CatalogRows.tsx` (outside the file list), which already had a stable key, `initialNumToRender={10}`, `useCallback` renderItem and `getItemLayout`. Left as-is.
- **New files beyond the list:** `PreviewSplit.tsx`, `line-above.ts(+test)`, `CatalogBody.tsx`, `ToolbarFace.tsx` — each extracted to keep touched files ≤ 250 lines (sanctioned by the task for EditorChrome/CatalogSheet).
- **"Line above" plumbing uses `LineAboveContext`** instead of a prop, because `BlockView.tsx` (outside the list) renders `BlockStrip`. Notes (`NoteEditor`) get no strip/action (prop is optional).
- `PreviewStartPill` lives in `PreviewSplit.tsx` to keep `preview.tsx` ≤ 250 (now 248).

### 4. Verification Boundary (Mandatory)

- **Proven (measured):** every gate in Tier 1 with the stated command and result; `git diff main -- packages/core/...` empty; touched files ≤ 250 lines (`ChapterEditor.tsx` exactly 250); new unit tests: `cue-preview-doc.test.ts` 4/4, `form-all-blueprints.test.ts` (34 blueprints × list/records ops), `line-above.test.ts`, `apps/reader/src/preview/view.test.ts` (load with `startBlockId` = block 2 scrolls the 3rd block; without it scrolls nothing), `surface-tiles.test.ts` 33/33, `pacing-queue.test.ts` 11/11.
- **Inferred / static only:** CueLivePreview WebView lifecycle (boot cover → `kn-preview-rendered` → live; teardown on drawer close; Replay remount after failure); CatalogHub keep-mounted removing Back jitter; `BlueprintCard` memo hits; toolbar face visual alignment (no screenshot taken); long-press popover and `router.setParams` restart.
- **Proven on handset (Redmi Note 12 `b7458278`, author + `adb`):** `adb install -r` Success; `am start -W` cold launch `Status: ok`, `TotalTime 1621 ms` (activity launch, not reader `firstPaint`); process alive, no `FATAL EXCEPTION` / `ANR in dev.kinetic` in logcat. Author confirmed by hand: **2.3 Preview from here / from start works**; **3.1 Line above inserts correctly**.
- **Failed on handset (author):** 2.2 live preview (icon only), 3.1 gap above every card, 3.3 face sizes + Highlight `==` — details in §7.
- **Untested:** `kn_api36_16k` emulator smoke (`firstPaint < 400 ms`, 0 ANRs, resting `bespoke-3d` plaque); live cue preview WebView/WebGL memory over open/close cycles (blocked until 2.2 renders); 3.2 picker Back jitter by eye; Samsung-safe IME focus after Line above. (`handoff-out/` commit match and independent secrets/forbidden-file scan verified clean by Orchestrator.)

### 5. Visual & UX Self-Critique

- Toolbar faces were never seen rendered; the 26 px quote glyph may sit high against the 18 px icons, and the 55% `warm` highlight pill needs a contrast check on dark themes.
- The 320 dp live preview frame is fixed-height; tall cues (records, multi-view windows) will scroll inside it.
- Insert strip is invisible until tapped (quiet by design) — discoverability relies on the "Line above" action.
- Cue preview theme mismatch (see Deviations) is visible when the Writer theme differs from the system scheme.

### 6. Leftover Debt & Follow-ups

- Add a `theme` host-control message to the reader preview protocol and send `packet.theme` from `CueLivePreview`.
- Set `windowSize={5}` in `CatalogRows.tsx` if the spec value is still wanted.
- Pass `onInsertProseAt` through `BlockView` as a prop and retire `LineAboveContext`.
- Wire `package.json` `android:apk` to pick `build-android-apk.sh` on Linux (currently PowerShell-only; run `bash scripts/build-android-apk.sh` directly).
- Run writer-shots with `--shots <dir>` to capture the new toolbar and Preview split.

### 7. Handset QA Findings — Open for Next Agent (Gemini)
Reported by the author on the Redmi Note 12 build of `OVERHAUL-07C-2.1`. **Not fixed in this run** (author asked to record only). Pointers are read-only observations, not verified fixes.

1. **2.2 Effect preview still shows only the icon, not a live preview.** *Likely root cause (static, high confidence):* `apps/writer/src/gimmicks/CuePreviewDrawer.tsx:18` imports `'./CueLivePreview.tsx'` **with the explicit `.tsx` extension**, so Metro resolves the web/default file and never picks `CueLivePreview.android.tsx`. The working platform split in the repo imports without an extension: `apps/writer/src/app/preview.tsx:10` → `'../preview/PreviewFrame'` (resolves `PreviewFrame.android.tsx`). Suggested fix: import `'./CueLivePreview'` (check the ESLint/TS `allowImportingTsExtensions` + import-extension rule accepts it, as `PreviewFrame` does), rebuild the APK, then confirm `testID="cue-live-preview"` appears and the boot cover clears on `kn-preview-rendered`.
2. **3.1 Empty space above every effect card.** Inserting works, but a gap now shows above every card instead of only above a leading card or between stacked cards. Pointers: `apps/writer/src/editor/UnifiedBlocks.tsx:171` renders `<InsertAbove>` when `needsLineAbove(segments, idx)` (`apps/writer/src/editor/line-above.ts`), which is true whenever the previous segment's `kind !== 'prose-run'`. Check which segment kinds actually precede cards on device (standalone/styled prose, dialogue, empty bridging runs from `prose-runs.ts`); the 20 dp strip (`InsertAbove`, `UnifiedBlocks.tsx:71`) also reserves height even when quiet. Spec intent: strip only above Block 0 when it is non-prose, and between consecutive non-prose blocks.
3. **3.3 Highlight and Strikethrough faces look smaller than the other toolbar icons.** Both are text-based marks in `apps/writer/src/editor/ToolbarFace.tsx` (`mark === 'highlight'` pill ~L68, `strike` ~L34/L72) next to 18 px Feather glyphs; match their optical size to the icon faces.
4. **Highlight button inserts literal `====` instead of starting highlighted text like Strikethrough does.** Pointer: `apps/writer/src/editor/inline-markup.ts:35,43` maps highlight to `==`. 3.3 only changed the button *faces* (`toolbar-faces.ts`, `ToolbarFace.tsx`, render path in `FormattingToolbar.tsx`), so this may be **pre-existing** — verify on `main` first, then compare the collapsed-caret (no selection) path for `highlight` against `strike` in the toggle/insert logic.

