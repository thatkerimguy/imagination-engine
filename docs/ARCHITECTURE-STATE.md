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
  - **Continuous Prose Editor (`apps/writer/src/editor/`):** `flow.ts` (`normalizeFlow`, `splitRunAtCaret`, `detectAutoSceneBreak`, `shouldExitDialogue`, `removeBlockInFlow`), always-live trailing prose canvas (`35%` viewport), compact `28 dp` bridging slots, Gboard-safe `submitBehavior="submit"` speaker exit, Backspace-at-start + inline `×` delete, collapsed-by-default (`0 dp`) metrics ribbon, labeled `Preview` pill in `EditorTopBar`, quiet empty-chapter placeholder hint, Layer 2 `AtmosphereControls` (`Sound` / `Particles` / `Lighting`) on `SceneBreakEditor` and `OutlineSheet`, and per-book Story Bible (`bookId`) scoping.
  - **Library, Notes, Settings, Help, Story Effects & Preview:** 12 calibrated Book Style presets (`ground`/`accent`/`felt`), plain-English author labels (`Book Style`, `Story Effects`, `Library Repair`), `"Start Here"` (6 essentials) shelf in `CatalogHub`, two-tier `CueSheet` / `BlueprintForm` (`Content` open, `Style & Behavior` collapsed with `Beat Stop` + immediate `Preview` drawer), empty Notes workspace hides `BookScopeChip` & `KindFilter`, single `Library Repair` row under `Settings → Diagnostics` (removed from Help), and refreshed offline Help `"What's New"` copy.
- **`apps/publish-api`:** Cloudflare Worker for authenticated R2 publish, share pages, and UGC moderation.

## 3. Hard Budgets & Release Invariants

- **Reader Initial JS:** `8.3 KB gz` measured (`<= 10.0 KB gz` target / `13.0 KB gz` hard cap); `scene-atmosphere` lazy `3.2 KB gz`; non-3D engine chunks `<= 6 KB gz`; zero `zod`, `@noble/*`, or `.knpack.json` in `apps/reader/dist`; `three`/`cannon-es` isolated to `bespoke-3d`.
- **Android v1.0:** API 36, universal release APK (`arm64-v8a` + `armeabi-v7a`, `119.2 MB`), `62/62` 16 KB `.so` alignment (`0x4000`), `zipalign -P 16` PASS, `assets/reader/` split bundle verified (`index.html` + 55 JS chunks), zero new native deps/`.so`, built via `pnpm android:apk` (`SENTRY_*` unset).
- **Packs & Audio Provenance:** 8 Ed25519-signed genre packs (**34** curated Layer 1 blueprints; `34/34` static critic green) in `scripts/gimmick-factory/dist/`, 18 Layer 2 scene atmosphere presets (`7` audio, `6` particle, `5` lighting), and machine-checked `docs/AUDIO-PROVENANCE.json` (`verify-audio-provenance.mjs`).

## 4. Active Debt & Upcoming Passes

- **`08A` / `08B`:** Dedicated `tr`/`es` localization pass (frozen on English fallback during `07C-1` and `07C-2`), single-SKU Play Billing.
- **CC0 Audio Samples:** Drop curated CC0 `.ogg`/`.mp3` beds/stingers into `apps/reader/public/audio/` with SHA-256 entries in `docs/AUDIO-PROVENANCE.json` (procedural WebAudio fallback currently active).
- **QA follow-up:** Interactive Gboard/Samsung IME typing & visual handset inspection (including `"Whisper"` unclipped pill, `Preview` pill, and 3D dice + Layer 2 scene atmosphere) on physical Android 15/16 handsets.
