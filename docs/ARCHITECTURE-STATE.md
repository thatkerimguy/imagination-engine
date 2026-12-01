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

- **`packages/core`:** Pure schemas, zero-dep reader guards, DNA tokens, node types (frozen after `07C-1`).
- **`packages/engines`:** 14 lazy engines + shared kit (`stage-glide` viewport-following WAAPI, `webgl-stage`, fast direct-lit `bespoke-3d` with Frame-0 resting SVG plaque & `data-settled="true"`, in-flow fused `artifact-doc` dossier tab).
- **`apps/reader`:** Vanilla TS + Vite PWA + Writer offline WebView preview. Routes: Bookshelf → Chapters (flattened for single-part books) / Parts → Reading (silent chapters skip curtain; audio unlocks once per session; passive cues never stall on interactive cards) + `/sandbox`.
- **`apps/writer`:** Expo React Native Android-first authoring app (SQLite v1.0, Cue Picker, Blueprint forms, Visual DNA Studio, EPUB/DOCX/MD/TXT/Royal Road export, R2 publish).
- **`apps/publish-api`:** Cloudflare Worker for authenticated R2 publish, share pages, and UGC moderation.

## 3. Hard Budgets & Release Invariants

- **Reader Initial JS:** `<= 10.0 KB gz` target (`13.0 KB gz` hard cap); non-3D engine chunks `<= 6 KB gz`; zero `zod`, `@noble/*`, or `.knpack.json` in `apps/reader/dist`; `three`/`cannon-es` isolated to `bespoke-3d`.
- **Android v1.0:** API 36, `62/62` 16 KB `.so` alignment, zero new native deps/`.so`, built via `pnpm android:apk` (`SENTRY_*` unset).
- **Packs:** 8 Ed25519-signed genre packs (100 blueprints) in `scripts/gimmick-factory/dist/`.

## 4. Active Debt & Upcoming Passes

- **Task B (`07C-1`):** Continuous native prose editor (`normalizeFlow`, `splitRunAtCaret`, `---` auto-break, Gboard-safe double-Enter exit, per-book Story Bible UI), Settings 3rd peer tab, SAF backup relocation, Library/Preview declutter, 1,000-word backup banner, Android APK & emulator gate.
- **`07C-2`:** 22 → 12 Visual DNA trim & palette recalibration using locked `ground`/`accent`/`felt`, Layer 2 Scene Breaks (`atmosphere`).
- **`08A` / `08B`:** Dedicated `tr`/`es` localization pass (frozen on English fallback during `07C-1`), single-SKU Play Billing.
