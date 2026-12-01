# ARCHITECTURE-STATE.md — Living Platform Manifest (v1.0)

> Updated at the end of every pass. Records the locked `packages/core` v1.0 contracts, active apps,
> budgets, Android release invariants, and tracked debt.

## 1. Locked `packages/core` v1.0 Contracts (Frozen After `07C-1`)

- **Content Schema (`packages/core/src/schema.ts` & zero-dep `packages/core/src/guard/content.ts`):**
  - `SCHEMA_VERSION = 1`.
  - `sectionLabels = ['Part', 'Volume', 'Arc']` (no `Season` default).
  - `NovelManifest`: `schemaVersion`, `id`, `title`, `subtitle?`, `author`, `sectionLabel`, `theme`, `seasons`, `visualDna?` (`enabledModules` removed).
  - `Block` discriminated union:
    - `prose`: `{ id, kind: 'prose', text: string (empty allowed while editing), style?, beatStop? }`
    - `dialogue`: `{ id, kind: 'dialogue', speaker, text, accentColor?, beatStop? }`
    - `scene-break`: `{ id, kind: 'scene-break', label?, timestamp?, atmosphere?, beatStop? }`
    - `cue`: `{ id, kind: 'cue', blueprintId, version, props, beatStop? }` (replaces v1 `module`)
  - `AtmosphereMeta`: `{ audioPreset?, particlePreset?, lightingPreset? }` (optional on `scene-break` & `ChapterDocument`).
- **Blueprint & Form Schema (`packages/core/src/gimmicks/types.ts`):**
  - `GimmickBlueprint`: optional `layer?: 'object' | 'scene'` (`blueprintLayer(bp)` defaults `audio-bed`/`particle-field`/`screen-fx` to `'scene'`, others to `'object'`).
  - `RecordColumn`: supports `multiline?: boolean` for multiline cells inside `records` fields (`views.lines`, `pages.body`).
- **Decoupled Visual DNA (`packages/core/src/dna/types.ts`, `guard.ts`, `resolve.ts`):**
  - `BookVisualDna` supports optional independent `ground` (`{ paperStock, darkLightnessFloor }`), `accent` (`{ hue, chroma, secondaryHue? }`), and `felt` (`'baize' | 'slate' | 'walnut'`).
- **Nodes & Story Bible (`packages/core/src/nodes/types.ts` & `apps/writer/src/db/schema.ts`):**
  - `WorkspaceMode` dissolved (every book opens as one continuous prose canvas with `+ Insert` cues, Preview, and Export).
  - Story Bible notes carry optional `bookId?: string` (`null`/`undefined` = General note), indexed on `nodes(book_id)`.

## 2. Active Apps, Packages & Routes

- **`packages/core`:** Pure schemas, zero-dep reader guards, DNA tokens, node types (frozen after `07C-1` Task A; 0-byte diff in Task B).
- **`packages/engines`:** 14 lazy engines + shared kit (`stage-glide` viewport-following WAAPI, `webgl-stage`, fast direct-lit `bespoke-3d` with Frame-0 resting SVG plaque & `data-settled="true"`, in-flow fused `artifact-doc` dossier tab).
- **`apps/reader`:** Vanilla TS + Vite PWA + Writer offline WebView preview. Routes: Bookshelf → Chapters (flattened for single-part books) / Parts → Reading (silent chapters skip curtain; audio unlocks once per session; passive cues never stall on interactive cards) + `/sandbox`. Preview mode hides duplicate `.kn-bar` and handles `{ type: 'settings' }` host control for the reader `Aa` sheet.
- **`apps/writer`:** Expo React Native Android-first authoring app (SQLite `SCHEMA_V1` / `kinetic-writer-v1.db`).
  - **Root Peer Tabs (`RootTabsPager` / `FolioTabBar` / `FolioNavRail`):** `Library | Notes | Settings` (all three use large serif display headers with no back arrow; `/search` is a pushed Stack screen reachable from Library & Notes headers).
  - **Continuous Prose Editor (`apps/writer/src/editor/`):** `flow.ts` (`normalizeFlow`, `splitRunAtCaret`, `detectAutoSceneBreak`, `shouldExitDialogue`, `removeBlockInFlow`), always-live trailing prose canvas (`45%` viewport), compact `28 dp` bridging slots, Gboard-safe `submitBehavior="submit"` speaker exit, Backspace-at-start + inline `×` delete, collapsed-by-default (`0 dp`) metrics ribbon, mystery `»` tab glyph removed, per-book Story Bible (`bookId`) scoping + quick scoped note creation.
  - **Library, Notes, Settings, Help & Preview:** Visual DNA typographic book covers, full-width single-book featured card, deduped `RECENT` (hidden when `<= 1` chapter), 1,000-word dismissible SAF backup prompt on Library; per-book filter + book scope chip in Notes (no stray chapter chip or floating sort row); `External backup folder` relocated from Help & Legal into `Settings → Backups & Data`; Preview top chrome trimmed to `← Back · Chapter Title · Restart · Aa`.
- **`apps/publish-api`:** Cloudflare Worker for authenticated R2 publish, share pages, and UGC moderation.

## 3. Hard Budgets & Release Invariants

- **Reader Initial JS:** `7.5 KB gz` measured (`<= 10.0 KB gz` target / `13.0 KB gz` hard cap); non-3D engine chunks `<= 6 KB gz`; zero `zod`, `@noble/*`, or `.knpack.json` in `apps/reader/dist`; `three`/`cannon-es` isolated to `bespoke-3d`.
- **Android v1.0:** API 36, `62/62` 16 KB `.so` alignment (`0x4000`), `zipalign -P 16` PASS, `assets/reader/` split bundle verified (`index.html` + 52 JS chunks), zero new native deps/`.so`, built via `pnpm android:apk` (`SENTRY_*` unset). Physical handset cold start: `firstPaint=180ms` (`< 400 ms` target).
- **Packs:** 8 Ed25519-signed genre packs (100 blueprints) in `scripts/gimmick-factory/dist/`.

## 4. Active Debt & Upcoming Passes

- **`07C-2`:** 22 → 12 Visual DNA trim & palette recalibration using locked `ground`/`accent`/`felt`, Layer 2 Scene Breaks (`atmosphere`).
- **`08A` / `08B`:** Dedicated `tr`/`es` localization pass (frozen on English fallback during `07C-1`), single-SKU Play Billing.
- **QA follow-up:** Re-run full `smoke.mjs` `leakRuns` (42 engine×tier combos) with faster SwiftShader or hardware WebGL, and verify interactive Gboard/Samsung IME typing flows + Live Preview on physical Android 15/16 handsets.
