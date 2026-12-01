# HANDOFF — OVERHAUL-07C-1 (Dual-Agent Harness, v1 Purge, Final v1.0 Core Schema, Fast 3D Dice, Reader Loop & Continuous Native Prose Editor)

## Tier 1 — Decision Header

- **Branch / Base:** `feat/overhaul-07c1-core-editor-dice` (Task A locked at `3c7549e` / `f273552`; base `main` @ `7622f0d` / `OVERHAUL-07B`).
- **Verdict:** **Ready for review** (all automated, bundle, Writer Playwright, static critic, Ed25519 pack, Android release APK 16 KB alignment, and physical Redmi Note 12 boot checks passed; emulator `kn_api36_16k` image not installed in fresh SDK and `smoke.mjs` 42-combo SwiftShader `leakRuns` loop timed out past 300s — both explicitly itemized under Verification Boundary).
- **Diff Footprint:**
  - Total vs `main`: `322` files changed, `+2,553 / -10,204` lines (includes Task A's full v1 purge of `packages/modules/`, `apps/writer/src/modules/`, `WorkspaceMode`, `WelcomeTourSheet`, `PRO` UI tags, dead QA scripts).
  - Task B delta vs Task A (`3c7549e`): `74` files changed + `5` new files (`+852 / -507` lines).
  - Locked `packages/core/` delta in Task B (`git diff 3c7549e -- packages/core`): **0 files / 0 bytes** (strictly frozen).
- **Key Measured Numbers:**
  - `pnpm check`: `tsc` ×3 PASS · `eslint . --max-warnings 0` (`0` warnings) · **148 test files / 1,467 tests** PASS.
  - `pnpm build` (`bundle-report.mjs`): **7.5 KB gz** initial Reader JS (`<= 10.0 KB` target / `13.0 KB` hard cap); `0` `zod`/`@noble`/`.knpack.json`; `three`/`cannon-es` isolated to `bespoke-3d`.
  - `pnpm factory:critic:static`: **100/100** blueprints across 8 packs (`0` failing); `pnpm factory:verify`: **8/8** Ed25519 signatures verified.
  - `smoke-packs.mjs`: **6/6** PASS · `writer-shots.mjs` (phone + tablet): **100% PASS, 0 console/page errors**.
  - Android release APK (`apps/writer/dist/kinetic-writer.apk`, `119.2 MB` universal): `verify-android-artifact.mjs` **PASS** (`62/62` 64-bit `.so` at `0x4000` 16 KB alignment, `zipalign -P 16` PASS, `assets/reader/index.html` + 52 lazy JS chunks).
  - Physical handset (`Redmi Note 12 / 23021RAAEG`, `b7458278`): cold start `dbOpened=141ms`, **`firstPaint=180ms`** (`< 400 ms`), `seedCheck=0ms hit`, `0` crashes/ANRs.
- **Generated Artifacts:** `handoff-out/` (via `pnpm handoff:packet`; verified gitignored and secret-free).

---

## Tier 2 — Deep Technical Record

### 1. Root Causes & Mechanical Changes

#### Task A Recap (Committed at `3c7549e` / `f273552`)
- **Dual-Agent Harness:** Added root `AGENTS.md` (`<= 120` lines, zero tool-routing rules), trimmed `CLAUDE.md`, created path-scoped `.claude/rules/` (`android-release.md`, `engines-dna.md`, `handoff-protocol.md`), `.agents/rules/` (`@` includes + `agy-fast-guardrails.md`), `.agents/skills/` (`handoff-packet`, `verify-apk`), `scripts/handoff-packet.mjs`, and near-square atlas tiling in `scripts/debug-visual-atlas.mjs`.
- **Clean-Slate v1 Purge:** Deleted `packages/modules/` (75 files), `apps/writer/src/modules/`, `packages/core/src/module-contract.ts`, `LegacyPill`, `enabledModules`, `WorkspaceMode`/`mode-policy.ts`, `PRO` UI tags, `WelcomeTourSheet.tsx`, obsolete shot scripts, and the invisible `save-status-saved` DOM hack.
- **Final v1.0 `packages/core` Schema Lock:** `proseBlockSchema` allows `text: z.string()` (`''` valid while editing); `kind: 'cue'` replaces `module`; `atmosphere` added to `scene-break` & `ChapterDocument`; `GimmickBlueprint.layer?: 'object' | 'scene'`; `RecordColumn.multiline?: boolean`; decoupled Visual DNA `ground`/`accent`/`felt`; `sectionLabels = ['Part', 'Volume', 'Arc']`; `DocRecord.bookId?: string`; clean `SCHEMA_V1` SQLite reset (`kinetic-writer-v1.db`).
- **Engines & Reader:** Removed `PMREMGenerator`/`RoomEnvironment` from `bespoke-3d` (replaced with `HemisphereLight` + `DirectionalLight`), added Frame-0 resting SVG plaque + `data-settled="true"`, in-flow fused `.kn-e-artifact-doc__tab`, viewport-following WAAPI `glideHeight`, silent-chapter curtain skip + once-per-session audio unlock, 1-part TOC flatten, non-blocking passive cues in `Pacer`, and restored Reader initial JS to `7.5 KB gz`.

#### Task B Mechanical Changes (Continuous Native Prose Editor & Structural UI/IA)

1. **Pure Continuous Flow Engine (`apps/writer/src/editor/flow.ts` + `flow.test.ts` — 18 tests):**
   - `normalizeFlow(blocks, newId?)`: enforces all three invariants with referential stability (never empty `[] → [prose('')]`, trailing attachment always followed by live empty prose block, duplicate empty plain prose collapsed).
   - `isBridgingEmptyRun(segments, index)`: identifies empty prose runs between two consecutive attachments so `ProseRun.tsx` collapses them to a compact `28 dp` tap-slot when unfocused and expands them on focus.
   - `splitRunAtCaret(blocks, targetBlockId, selection, attachment, newId?)`: atomically splits prose at `{ start, end }` into `[beforeProse, attachment, afterProse]` in one `ChapterDraft` boundary undo step.
   - `detectAutoSceneBreak(prevMarkdown, nextMarkdown)` & `splitRunAtRule(...)`: detects standalone `---` + Enter and atomically splits into `[beforeProse, sceneBreak, afterProse]`.
   - `shouldExitDialogue(prevText, nextText)` & `exitDialogueInFlow(...)`: strips trailing `\n\n` (double-Enter) or `\n` (Enter on empty spoken line) and commits cleaned text + transfers focus to `afterProse` in one undo step.
   - `isAttachmentEmpty(block)`, `removeBlockInFlow(blocks, id)`, `precedingAttachment(blocks, firstBlockId)`: zero-modal delete for empty scene breaks / speaker lines and Backspace-at-start attachment removal/selection.

2. **Native Surface & Focus Transfer (`apps/writer/src/editor/` & `apps/writer/src/store/`):**
   - `apps/writer/src/store/use-chapter-draft.ts`: normalizes loaded chapter blocks via `normalizeFlow` on open so the trailing live canvas exists from frame 0 without polluting Undo history.
   - `apps/writer/src/editor/rich-surface-types.ts`, `EnrichedSurface.tsx`, `PlainSurface.tsx`: added `onBackspaceAtStart` wired via `onKeyPress` (`key === 'Backspace'` on empty run) for both native `EnrichedMarkdownTextInput` and `PlainSurface`.
   - `apps/writer/src/ui/GrowingTextInput.tsx`: derives height as `Math.max(minHeight, contentHeight)` so dynamic `minHeight` transitions (bridging `28 dp` ↔ focused, trailing `45%` canvas) apply immediately.
   - `apps/writer/src/editor/ProseRun.tsx` & `UnifiedBlocks.tsx`: trailing prose canvas receives `Math.round(height * 0.45)` minHeight (`0.6` on blank chapter); bridging empty runs collapse to `28 dp` with no placeholder clutter.
   - `apps/writer/src/editor/DialogueBlockEditor.tsx` & `RichProseInput.tsx`: focus starts on Speaker when empty; Speaker uses `returnKeyType="next"` + `submitBehavior="submit"` focusing spoken text via `inputRef` without Android 15 IME bounce; spoken text calls `onExitDialogue` on double-Enter / Enter-on-empty.
   - `apps/writer/src/editor/BlockView.tsx`: selected non-prose attachments render a subtle inline `×` delete button (`block-delete-inline-<id>`) so Gboard/Samsung `onKeyPress` quirks never trap the author; empty prose blocks never show `"Not saved until filled in"`.
   - `apps/writer/src/editor/use-editor-actions.ts`, `use-unified-editing.ts`, `use-surface-tools.ts`, `use-block-handlers.ts`, `use-format-actions.ts`: wired `splitRunAtCaret`, `detectAutoSceneBreak`, `exitDialogue`, `backspaceAtStart`, and `pendingFocus` in `useSurfaceTools` so newly created `afterProse` runs focus immediately on mount with IME open.
   - `apps/writer/src/editor/toolbar-faces.ts` & `use-ribbon-collapse.ts`: removed mystery `»` (`tab`) button from `stripTools`; defaulted `useRibbonCollapse` to `useState(true)` (`0 dp` collapsed on fresh chapter/note open on Android & web).

3. **Per-Book Story Bible (`bookId` Scoping):**
   - `apps/writer/src/editor/story-bible.ts` & `story-bible-source.ts`: added `bookId?: string` on `MentionNote` and `scopeNotesForBook(notes, activeBookId)`; updated `matchNotes` to rank active-book notes first, followed by General notes, strictly excluding other books' notes.
   - `apps/writer/src/editor/use-story-bible.ts`, `ChapterEditor.tsx`, `EditorQol.tsx`, `StoryBiblePopover.tsx`, `apps/writer/src/app/novel/[novelId]/chapter/[seasonId]/[chapterId].tsx`: threaded `novelId` through Story Bible autocomplete and added `+ New note` (`story-bible-new-note`) inside the popover defaulting `bookId` to the active book.
   - `apps/writer/src/notes/NotesWorkspace.tsx`, `use-notes-data.ts`, `note-filter.ts`, `NoteHeader.tsx`: added horizontal Book filter pills (`All books | General | <Book titles>`) in Notes (creating notes under a book filter sets `bookId`, otherwise `undefined` General) and a tappable `note-book-chip` inside `NoteHeader` to reassign `bookId`.

4. **Structural UI & Information Architecture (`apps/writer/` + tiny Preview hook in `apps/reader/`):**
   - **Settings 3rd Peer Tab (`routes.ts`, `pager-shell.tsx`, `RootTabsPager*.tsx`, `settings/SettingsView.tsx`, `app/settings.tsx`, `app/search.tsx`, `app/_layout.tsx`, `LanguageRow.tsx`):** `TAB_ROOTS` is now `Library | Notes | Settings`. `SettingsView` uses the same large serif `display` header (`Settings`), keeps the bottom tab bar visible with **no `←` back arrow**, and organizes rows into 4 hairline-separated `CardGroup` cards (`Display`, `Writing & Haptics`, `Backups & Data`, `Diagnostics`). `Search` (`/search`) is now a pushed Stack screen reachable via top-right magnifying-glass buttons in Library (`open-search`) and Notes (`notes-search`).
   - **External Backup Folder Relocation (`app/help.tsx`, `help/HelpSections.tsx`, `help/help-content.ts`):** Removed `<BackupSection />` and `BACKUP_CARDS` from Help & Legal (keeping Help strictly reference); mounted `ExternalFolderRow` directly inside `Settings → Backups & Data` (alongside `/settings-backup`).
   - **Library & Notes Declutter (`LibraryView.tsx`, `NovelCard.tsx`, `NovelTile.tsx`, `BookCoverThumb.tsx`, `novel-summary.ts`, `RecentStrip.tsx`, `recent-items.ts`, `NotesWorkspace.tsx`):**
     - `filterLibraryRecent`: deduplicates `ContinueCard`'s latest chapter out of `RECENT` and hides `RECENT` completely when `chapterCount <= 1`.
     - `NotesWorkspace.tsx`: removed `<RecentStrip />` (eliminating the stray `Snake Eyes` chapter chip) and moved Sort (`sliders`) into `headerRight` (eliminating the stray floating icon row).
     - `LibraryView.tsx` + `BookCoverThumb.tsx` + `novel-summary.ts`: single-book libraries render a full-width featured `NovelCard` instead of a half-empty 2-column grid; default covers resolve each book's Visual DNA palette (`coverBg`, `coverInk`, `accent`) and render a typographic cover with spine + rule + serif title/author instead of a grey monogram box.
   - **1,000-Word Automatic Backup Prompt (`backup-settings.ts`, `backup-prompt.test.ts`, `library/BackupPromptBanner.tsx`):** Added `backupPromptDismissedAt`, `BACKUP_PROMPT_WORD_THRESHOLD = 1000`, `shouldShowBackupPrompt`, and dismissible inline Library banner `"Protect your draft — pick an automatic backup folder"` linking directly to `Settings → Backups & Data` (`/settings-backup`).
   - **Clean Preview Chrome (`apps/writer/src/app/preview.tsx`, `use-preview-payload.ts`, `protocol.ts`, `apps/reader/src/preview/protocol.ts`, `view.ts`, `styles.css`):** Removed the 4-tab `Auto | Full | Light | Calm` `SegmentControl` and toolbar box from Preview; Stack header shows only `← Back`, `<chapterTitle>`, `Restart` (`preview-restart`), and `Aa` (`preview-settings`). Tapping `Aa` sends `{ type: 'settings' }` over postMessage to open `apps/reader`'s `Reading settings` sheet; `html[data-preview='1'] .kn-bar { display: none; }` hides the duplicate inner reader bar.

---

### 2. Contracts & Surface Deltas

- **`packages/core`:** Frozen at Task A (`3c7549e`); 0 lines changed in Task B.
- **SQLite:** Unchanged from Task A's clean `SCHEMA_V1` (`kinetic-writer-v1.db`, `nodes_book_kind` index already wired).
- **Backup Settings KV (`setting/backup`):** Optional numeric `backupPromptDismissedAt?: number`.
- **Preview Bridge (`protocol.ts` writer & reader):** Added `{ type: 'settings' }` host control message (lazy-loads `views/settings.ts` in reader; 0 bytes added to initial JS).
- **Navigation / Routes:**
  - `TAB_ROOTS`: `['library', 'notes', 'settings']` (replaced `'search'`).
  - `parentHref('/settings') === null`; `tabForPath('/settings') === 'settings'`.
  - `parentHref('/search') === '/'`; `tabForPath('/search') === null`.
- **i18n (`en` updated; `tr`/`es` frozen on English fallback until `08B`):**
  - Added English keys: `tab.settings`, `library.backupPrompt`, `library.backupPromptDismiss`, `settings.section.display`, `settings.section.writing`, `settings.section.backups`, `settings.section.diagnostics`, `notes.filter.allBooks`, `notes.filter.general`, `preview.settings`.
  - Changed `esCore`, `esScreens`, `trCore`, `trScreens` type annotations to `Partial<Record<...>>` matching Task A's `esContent`/`trContent`.

---

### 3. Deviations & Trade-Offs

1. **Search Relocation:** Promoting `Settings` to the 3rd bottom peer tab (`Library | Notes | Settings`) replaced `Search` in `TAB_ROOTS`. Rather than dropping global search, `/search` was converted to a pushed Stack screen accessible from a top-right magnifying-glass icon in both `Library` and `Notes`.
2. **Mystery `»` (`tool-tab`) Removal:** Removed `'tab'` from `stripTools()` in `toolbar-faces.ts` while keeping `'tab'` in `TOOL_IDS` so existing saved `WriterPrefs` normalize cleanly.
3. **Android SDK Reinstallation & Physical Handset vs `kn_api36_16k` Emulator:** `C:\Users\Kerim\AppData\Local\Android\Sdk` was absent on the build machine. With user approval, `scripts/build-android-apk.ps1 -InstallTools` reinstalled Android command-line tools, `platform-tools`, `platforms;android-35`, and `build-tools;35.0.0` (and Gradle installed `android-36`/NDK), producing the verified release APK. Because the fresh SDK did not include the `emulator` package or `android-36/google_apis_ps16k` system image, live APK install and cold-start boot telemetry were verified directly on the user's connected physical Android phone (Redmi Note 12 `23021RAAEG`).
4. **`smoke.mjs` `leakRuns` Duration on SwiftShader:** Reader pass (Chrome Tide v2 chat + 3D dice + audio-bed), preview bridge pass (valid, inline markup/XSS, invalid draft rejection, mid-chapter sequential resume), live Calm proofs (all 6 engines, runtime 0, no reload), and keyboard reveal checks all passed; the subsequent 42-combo `leakRuns` (`14 engines × 3 tiers × 20 runs` in SwiftShader) exceeded 300s and was terminated so the rest of the sequential pipeline could finish cleanly.

---

### 4. Verification Boundary (Mandatory)

#### Proven (Measured with Exact Commands & Results)
- **`pnpm check`:** Exit 0 — `tsc` ×3 (`tsconfig.json`, `apps/writer/tsconfig.json`, `apps/publish-api/tsconfig.json`), `eslint . --max-warnings 0` (`0` warnings), Vitest **148 files / 1,467 tests** PASS (including 18 new `flow.test.ts` tests, 3 new `backup-prompt.test.ts` tests, updated `story-bible.test.ts`, `routes.test.ts`, `toolbar-faces.test.ts`, `help-content.test.ts`).
- **`git diff 3c7549e -- packages/core`:** Empty output (0 bytes modified in frozen `packages/core`).
- **`pnpm build` (`node scripts/bundle-report.mjs`):** Exit 0 — Initial Reader JS **7.5 KB gz** (`<= 10.0 KB` target / `13.0 KB` cap); `three`/`cannon-es` isolated to `bespoke-3d`; `0` `zod`, `@noble`, or `.knpack.json` in `apps/reader/dist`.
- **`pnpm factory:critic:static` & `pnpm factory:verify`:** Exit 0 — 100/100 blueprints green (`0` failing); 8/8 Ed25519 pack signatures + SHA-256 verified.
- **`node scripts/smoke-packs.mjs`:** Exit 0 — 6/6 pack download/signature/tamper/FTS5 tests PASS.
- **`pnpm build:preview-bundle` & `pnpm writer:export`:** Exit 0 — offline preview HTML (`244.2 KB gz`) and Expo Web export (`dist-web`) built cleanly.
- **`node scripts/writer-shots.mjs` (phone 390×844 + tablet 1280×800):** Exit 0 — **0 console errors, 0 page errors**; verified collapsed-by-default metrics ribbon (`0 dp`), removed `tool-tab`, offline live preview with `Restart + Aa` and zero tier bar, Settings 3rd peer tab (`Library | Notes | Settings`) + `/settings` deep-link settling on `/` + 4 clipped rounded cards, Notes & Library flows, EPUB 3 OCF export, Trash/Restore, and Tablet rail switching.
- **`scripts/build-android-apk.ps1 -InstallTools` (`SENTRY_*` unset):** Exit 0 — Gradle `assembleRelease` BUILD SUCCESSFUL → `apps/writer/dist/kinetic-writer.apk` (`119.2 MB` universal).
- **`node scripts/verify-android-artifact.mjs apps/writer/dist/kinetic-writer.apk`:** Exit 0 — `RESULT: PASS`, `zipalign -c -P 16 -v 4` PASS, **`62/62` 64-bit `.so` at `0x4000` (16 KB) alignment**, `assets/reader/index.html` + 52 lazy JS chunks verified.
- **Physical Android Handset Install & Cold-Start Telemetry (`adb -s b7458278`, Redmi Note 12 `23021RAAEG`):** `adb install -r` Success; fresh-install cold launch `dbOpened=367ms`, `firstPaint=427ms`, 8 packs seeded post-paint in `2996ms`; steady-state cold launch **`dbOpened=141ms`, `firstPaint=180ms` (`< 400 ms`), `seedCheck=0ms hit`**, `0` crashes/ANRs in `logcat`.
- **`pnpm handoff:packet`:** Executed and verified secret-free & gitignored (see Step 7 verification below).

#### Inferred / Static Only
- Native Android `EnrichedMarkdownTextInput` `onKeyPress` Backspace-at-start behavior and `TextInput` `submitBehavior="submit"` zero-bounce focus transition on Gboard / Samsung Keyboard (typechecked against `react-native-enriched-markdown` `.d.ts` and React Native 0.88 types, logic unit-tested via `flow.test.ts`, runtime verified on Web via `PlainSurface`).
- `Settings → Backups & Data` native SAF folder picker (`ExternalFolderRow`) and 1,000-word banner navigation on Android (unit-tested in `backup-prompt.test.ts` and verified on web via Playwright).

#### Untested / Needs Physical Handset or Emulator System Image
- Interactive touch verification on the connected Redmi Note 12 (or `kn_api36_16k` emulator once the `emulator` + `android-36/google_apis_ps16k` SDK packages are installed):
  - Typing `---` + Enter, double-Enter exit from Speaker lines, and tapping trailing whitespace below cues/dialogue on Gboard / Samsung Keyboard.
  - Opening Live Preview on device to visually confirm `0` ANRs, `bespoke-3d` resting SVG plaque, fused dossier tab, and `Aa` sheet via the Preview top bar.
  - Confirming `Settings` bottom-tab symmetry, Visual DNA cover card, and `0 dp` collapsed metrics visually on the handset.
- Full `smoke.mjs` 42-combo `leakRuns` completion (reader pass, preview pass, 6-engine live Calm proofs, and keyboard reveals all passed before the 300s timeout during SwiftShader `leakRuns`).

---

### 5. Visual & UX Self-Critique

- **Notes Book Filter + Kind Filter Stacking:** When a library has multiple books, showing both the horizontal Book filter pill strip and the horizontal Kind filter pill strip stacked at the top of Notes adds ~40 dp of vertical chrome above the list. In `07C-2` / `08A`, consider collapsing Book scope into a single compact dropdown chip beside the title if users accumulate many books.
- **Note Book-Scope Reassignment (`NoteHeader`):** Tapping `note-book-chip` cycles through `General → Book 1 → Book 2 → ...`, which is fast for 1–3 books; a small picker sheet will scale better once authors have 5+ books.
- **Single-Book Cover Sizing:** The featured single-book `NovelCard` uses an `80 dp` Visual DNA cover thumbnail next to metadata, which balances nicely on 390 dp phones, though custom cover art vs typographic DNA cover visual polish on tablet widths (`>= 840 dp`) can be refined further in `07C-2`'s Visual DNA calibration pass.

---

### 6. Leftover Debt & Follow-Ups

- **`07C-2`:** Trim 22 → 12 Visual DNA archetypes and recalibrate palettes using the locked `ground`/`accent`/`felt` tokens; wire Layer 2 Scene Breaks (`atmosphere` metadata already locked in `packages/core`).
- **`08A` / `08B`:** Dedicated Turkish (`tr`) and Spanish (`es`) localization pass for all new `07C-1` English keys (currently cleanly falling back to English); single-SKU Play Billing.
- **Android Emulator Image:** If automated `kn_api36_16k` emulator testing is desired on this PC later, run `sdkmanager "emulator" "system-images;android-36;google_apis_ps16k;x86_64"`.
