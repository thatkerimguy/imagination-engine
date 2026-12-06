# HANDOFF — OVERHAUL-07C-2.1 (Polish, Handset QA Rounds 1–2 & Bottom Toolbar Control Pass)

## Tier 1 — Decision Header

- **Branch / Base:** `feat/overhaul-07c2-1-polish` (base `main` @ `f59f172`; code commits `82522fb`, `9c1cc24`, `0012c3a`, plus this handoff commit).
- **Verdict:** **Ready for merge** — all 9 polish items + Round 1 & Round 2 handset QA findings resolved and verified on Redmi Note 12 (`b7458278`) via single-ABI `arm64-v8a` APK. Universal APK rebuild on `0012c3a` explicitly deferred to `OVERHAUL-08A`/`09` per author (zero native `.so` or Gradle dependency changes since the verified 62/62 16 KB universal APK on `9c1cc24`).
- **Locked `packages/core` Contracts (`schema.ts`, `guard/`, `dna/types.ts`, `dna/resolve.ts`):** **0 bytes** (`packages/core` overall: **0 files**).
- **Measured Gates (CachyOS Linux, run strictly sequentially on `0012c3a`):**
  - `pnpm check`: `tsc` ×3 (`0` errors) + `eslint . --max-warnings 0` (`0` warnings) + `vitest run` → **158/158 files, 1,553/1,553 tests** PASS.
  - `pnpm build` + `node scripts/bundle-report.mjs`: Reader initial JS **8.3 KB gz** (target 10.0 / cap 13.0); `three`/`cannon-es` isolated to `bespoke-3d` lazy chunks; **0** `zod`/`@noble`/`.knpack.json` leaks.
  - `pnpm factory:critic:static`: **34/34** blueprints in 8 packs, 0 failing · `pnpm factory:verify`: **8/8** packs Ed25519 + sha256, audio provenance OK.
  - `NODE_PATH="$HOME/.local/lib/node_modules" node scripts/smoke.mjs`: **42/42** v2 engine×tier leak checks clean, bespoke-3d 0 leaks after 3 runs, **0** console errors.
  - `pnpm writer:export` + `NODE_PATH="$HOME/.local/lib/node_modules" node scripts/writer-shots.mjs`: phone + tablet suites PASS, **0** console errors.
  - Android Release APK: `9c1cc24` universal APK verified **62/62** 64-bit `.so` at 16 KB (`0x4000`), offline reader assets PASS; `0012c3a` single-ABI `arm64-v8a` APK built & installed cleanly on Redmi Note 12 (`b7458278`).
- **Artifacts:** `handoff-out/` (via `pnpm handoff:packet`), `debug-audit/` (via `debug-visual-atlas.mjs --with-writer`).

---

## Tier 2 — Deep Technical Record

### 1. Root Causes & Mechanical Changes

#### Slice 1 — Reader & Engines (`82522fb`)

- **1.1 Toroidal seamless surface tiles** — `packages/engines/src/shared/surface-tiles-draw.ts` (`WRAP9`, `wrap9`, `grid`), `surface-tiles.ts` (parchment gradient inside wrap loop, normalized `crt-glass`/`newsprint`, `paintMaterialTile`).
- **1.2 Editor's Footnote (`margin-note`)** — `packages/engines/src/margin-note/styles.ts`: removed negative horizontal margins, centered 44×44 `::after` touch target, 32×32 circular close, `min-height: 40px` callout.
- **1.3 Three-class cue queue** — `apps/reader/src/reading/cue-class.ts` (inline / beat / ambient classification), `apps/reader/src/reading/pacing.ts` (`BEAT_CAP_MS = 5000`, `BREATHE_PAUSE_MS = 250`, tap-to-advance escape hatch), `apps/reader/src/views/reading.ts` (`engineOf` wired into `Pacer`).

#### Slice 2 & 3 — Writer Cue Editing & Polish (`82522fb`)

- **2.1 "Move down deletes line" across all 34 effects** — `apps/writer/src/gimmicks/row-ops.ts`, `RowHead.tsx`, `form-records.tsx`; `apps/writer/src/ui/inline-slop.ts` + `IconBtn.tsx` (eliminated overlapping 48 dp hitSlop onto adjacent Delete button); 34-blueprint automated test (`form-all-blueprints.test.ts`).
- **2.2 Real live effect preview** — `cue-preview-doc.ts`, `CueLivePreview.android.tsx` (single `KnReaderFrame`, silhouette cover/fallback, teardown on drawer close), `CueLivePreview.tsx` (web silhouette), `CuePreviewDrawer.tsx` (Replay header action), `CueSheet.tsx`, `Sheet.tsx` (`headerAction?`).
- **2.3 Smart Preview from here / from start** — `line-above.ts` (`previewStartId`), `ChapterEditor.tsx`, `PreviewSplit.tsx` (`PreviewSplit` + `PreviewStartPill`), `EditorChrome.tsx`, `app/preview.tsx`.
- **3.1 Start a new line above gimmick cards** — `line-above.ts` (`insertBlockAt`, `needsLineAbove`), `UnifiedBlocks.tsx`, `ChapterEditor.tsx`, `BlockStrip.tsx` (`LineAboveContext`, `"Line above"` action).
- **3.2 Story Effect Picker jitter** — `CatalogBody.tsx` (keeps `CatalogHub` mounted under `display: 'none'`), ref-stable `insert` and memoized `listProps` in `CatalogSheet.tsx`.
- **3.3 Unified toolbar faces** — `toolbar-faces.ts`, `ToolbarFace.tsx`, `FormattingToolbar.tsx`.
- **Linux APK build script** — `scripts/build-android-apk.sh` (`--abi`, `--skip-prebuild`, `--install`, unsets `SENTRY_*`, guards against partial keystore mismatch).

#### Handset QA Rounds 1–2 & Bottom Toolbar Control Pass (`0012c3a`)

- **2.2 Android platform resolution + compact/theme/no-curtain live cue preview:**
  - `CuePreviewDrawer.tsx`: switched `'./CueLivePreview.tsx'` → extensionless `'./CueLivePreview'` so Metro resolves `CueLivePreview.android.tsx`.
  - `apps/writer/src/preview/protocol.ts`, `apps/reader/src/preview/protocol.ts`, `cue-preview-doc.ts`, `apps/reader/src/preview/view.ts`, `apps/reader/src/styles.css`: added optional `compact?: boolean` and `theme?: 'dark' | 'light'` on `PreviewLoadMessage` / `PreviewLoad`. Compact cue previews hide `.kn-hero` / `.kn-chapter-end` (preventing clipping and missed `Pacer.visible` triggers in the 320 dp frame), apply the Writer's dark/light scheme (`data-theme`), unlock Web Audio via Reader prefs, and skip the blocking `"Play with sound on"` curtain (`curtain: !load.compact && !audioUnlocked`).
- **3.1 Tight & symmetric card spacing:**
  - `line-above.ts` (`needsSpaceBelow`): returns `needsLineAbove(segments, idx) && !needsLineAbove(segments, idx + 1)`.
  - `UnifiedBlocks.tsx`: moved `<InsertAbove>` (`INSERT_STRIP = 6`, `hitSlop: { top: 10, bottom: 6 }`) inside each card's outer `<View onLayout={...}>` (eliminating the doubled `8 dp` ScrollView flex gap — `28 dp` → `6 dp` — while keeping `onLayout` coordinates relative to `ScrollView`), and added matching `paddingBottom: 6` when `needsSpaceBelow` is true.
- **Native WYSIWYG Highlight toggle (zero literal `====`):**
  - `markdown-bridge.ts`: bridged `==highlight==` ↔ `||spoiler||` (`isEnrichedSafe` accepts paired `==...==` while keeping `|`, lone `=`, `===`, `====` on `PlainSurface`; added `'=='` to `DELIMS`).
  - `rich-surface-types.ts`, `EnrichedSurface.tsx`, `PlainSurface.tsx`, `RichSurface.tsx`, `use-surface-tools.ts`: wired `toggleHighlight` → native `toggleSpoiler()` with `markdownStyle.spoiler: { color: colors.ink, backgroundColor: withAlpha(colors.warm, 0.3) }`, reported `highlight: s.spoiler.isActive`, and narrowed `RichSurface` handover regex to `/\{/`.
- **Empty `"Write here..."` block focus + full bottom toolbar control pass:**
  - `ProseRun.tsx` + `use-surface-tools.ts`: `ProseRun` now calls `onSelect(run.blockIds[0])` on `onFocus` when not yet in-run (enabling all toolbar marks & styles immediately on empty `"Write here..."` blocks), and `use-surface-tools.ts` resets `formats` to `NO_FORMATS` when switching runs.
  - `UnifiedBlocks.tsx`, `ProseRun.tsx`, `RichSurface.tsx`, `RichProseInput.tsx`, `use-format-actions.ts`, `use-unified-editing.ts`: wired `blockStyle` and `proseStyle` into standalone `ProseRun` segments (`H1/H2/H3`, `Bullet`, `fgColor`, `bgColor`, `emphasis` render live inside native `EnrichedSurface`; `Align` `center`/`right`, `Quote`, and `whisper` route via `plainOnly` with `useEffect`-tracked transition focus so initial chapter open never auto-focuses); `styleBlock` keeps focus when a paragraph splits out of a multi-paragraph run.
- **Uniform toolbar icon sizing & `separator` enablement:**
  - `ToolbarFace.tsx` & `FormattingToolbar.tsx`: scaled `letter` (`19 px`), `badge` (`16 px` in `minWidth: 24`), `quote` (`22 px` centered), `colorLetter` (`18 px`), `H` off-state (`19 px`), and switched Mention `@` to Feather `at-sign` (`18 px`).
  - `toolbar-faces.ts`: removed `'separator'` from `TEXT_TOOLS` so scene breaks insert cleanly from any selected block.

### 2. Contracts & Surface Deltas

- **Preview protocol (non-core):** optional `compact?: boolean`, `theme?: 'dark' | 'light'` on `PreviewLoadMessage` (`apps/writer/src/preview/protocol.ts`) and `PreviewLoad` (`apps/reader/src/preview/protocol.ts`).
- **Props:** `SheetProps.headerAction?`, `CuePreviewDrawerProps.props?`/`.theme?`, `CueLivePreviewProps`, `EditorTopBar` `onPreviewFromHere?`/`onPreviewFromStart?`, `UnifiedBlocksProps.onInsertProseAt?`, `ProseRunProps.blockStyle?`/`.proseStyle?`, `RichSurfaceProps.plainOnly?`, `FormatActionsInput.onStyleBlock?`.
- **i18n (English only; `tr-*`/`es-*` stay `Partial<Record<...>>` until `08B`):** `en-gimmicks.ts` `cue.replay`, `cue.previewLoading`; `en-editor.ts` `preview.fromHere`, `preview.fromStart`, `preview.options`, `preview.fromSelected`, `preview.restartFromStart`, `blocks.lineAbove`, `blocks.insertAbove`.
- **Schemas / SQLite / `packages/core`:** unchanged (`0` bytes).

### 3. Verification Boundary (Mandatory)

- **Proven (measured on `0012c3a`):** `pnpm check` (158/158 files, 1,553/1,553 tests, 0 TS errors, 0 ESLint warnings); `pnpm build` + `bundle-report.mjs` (8.3 KB gz initial Reader JS, 0 leaks); `factory:critic:static` (34/34); `factory:verify` (8/8); `smoke.mjs` (42/42 clean, 0 console errors); `writer:export` + `writer-shots.mjs` (phone + tablet PASS, 0 console errors); `git diff main -- packages/core/...` empty; all 26 Round 1–2 TS/TSX files `<= 223` lines.
- **Proven on handset (Redmi Note 12 `b7458278`):** `0012c3a` single-ABI `arm64-v8a` APK installed and tested by author; Round 1 verified live cue preview, smart preview, line above, and strike/highlight icon sizes; Round 2 resolved the compact preview sound curtain, symmetric card spacing, empty-block formatting, live `ProseRun` block styles (`H1–H3`/`Align`/`Quote`/`Bullet`/`fgColor`/`bgColor`), and remaining toolbar icon sizes.
- **Deferred / Untested on `0012c3a`:** Universal multi-ABI APK rebuild deferred to `OVERHAUL-08A`/`09` per author (last universal APK verified 62/62 16 KB `.so` on `9c1cc24`, with zero native dependencies added since); `kn_api36_16k` emulator cold-start benchmark deferred to `OVERHAUL-08B`.

### 4. Leftover Debt (Tracked in Subsequent Directives)

- `tr` / `es` localization parity unfreeze (`OVERHAUL-08B`).
- Bundled CC0 audio assets + `docs/AUDIO-PROVENANCE.json` hashes (`OVERHAUL-08B`).
- Cold-start `firstPaint < 400 ms` pass (`OVERHAUL-08B`).
- Wire `package.json` `"android:apk"` cross-platform wrapper for `scripts/build-android-apk.sh`.
