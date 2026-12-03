# HANDOFF — OVERHAUL-04B: Unified 22-DNA Design System & 14-Engine Physical Craft Upgrade

Branch `feat/overhaul-04b-design-system-craft-upgrade` off `main` @ `36d535d` (OVERHAUL-04A merged).
Main Opus 5.5 (Medium) owned Phase A, Phase C and QA. Two `builder-sonnet` workers ran in parallel on
disjoint folders: Worker 1 had 13 engines, Worker 2 had the Writer. A single `qa-runner` (Haiku) did the
final sweep.

## 1. Architecture & contract diff

**`@kn/core/dna`** (brief explicitly authorises `packages/core/src/dna` edits over the frozen-core rule).

- `types.ts`:
  - `FONT_VOICES` gains `serif-literary`, `serif-slab` and `serif-classical`, for 9 voices. `TypographyVoice` is an alias.
  - `ORNAMENT_GRAMMARS` has **24** values: 8 core, 8 speculative and 8 grounded.
  - `SURFACE_MATERIALS` has **15** canonical generators plus `clean`.
  - New: `DNA_CATEGORIES` / `DnaCategory` (`core | genre | grounded`).
  - New: optional `ornament.radiusPx` (0..24) carries the calibrated px radius from the matrix. It
    wins over the coarse `radius` step, and the Writer drops it when an author picks a Corners chip.
- `resolve.ts`:
  - New tokens: `--dna-recessed`, `--dna-specular`, `--dna-paper-bg/-edge/-line/-margin`,
    `--dna-felt-bg` and `--dna-brass-accent`.
  - New aliases the snippets need: `--dna-secondary`, `--dna-border-strong`,
    `--dna-accent-soft/-secondary-soft` and `--dna-rule`.
  - The paper and felt grounds join the contrast-clamp set, so ink and accents are guaranteed on them too.
- Registry split, every file ≤ 140 lines:
  - `archetypes-core.ts` (6), `archetypes-speculative.ts` (8), `archetypes-grounded.ts` (8).
  - `archetypes.ts` composes `DNA_ARCHETYPES` (alias `BOOK_DNA_ARCHETYPES`), `DNA_CATEGORY_IDS` and
    `dnaCategoryOf`.
  - New subpath export `@kn/core/dna/archetypes`.
- **22 archetypes**, seeded with the exact matrix palette, triads, ornaments, surfaces and radii. The 6
  Core presets were recalibrated to the matrix. Their motion, atmosphere and sonic axes are unchanged.

**`@kn/engines/shared`.**

- `archetypes-css.ts` holds the 4 container rules `.kn-e.kn-arch-{diegetic,artifact,frameless,stage}`
  plus the DNA-adaptive silhouettes (chamfer clip-path, ruler, rivet, crop, colophon, bookplate inset).
  It also has the shared `.kn-status-dot` (1.8 s), the `.kn-eq` 4-bar EQ (data-playing) and the
  Calm-freeze rules.
- `mountFrame(..., { archetype })` sets `data-archetype` and `data-ornament`. `frameless` and `stage`
  never mount ornaments. `artifact` drops the 6 instrument grammars, so paper never gets sci-fi
  brackets (enforced in code and in a unit test).
- Ornaments use nested `<svg x/y>` anchors, so nothing stretches. `ornaments.ts` holds the 8 legacy
  recipes, `ornaments-recipes.ts` the corner motifs and `ornaments-grounded.ts` the edge motifs. DNA
  colours go through inline `style`, because SVG presentation attributes cannot read `var()`. A test
  asserts no `stroke="var(` leaks.
- `surface-tiles-draw.ts` adds the 9 new Mulberry32 128² Canvas 2D materials. Mottled-stone and topo
  get wrapped copies so they tile seamlessly. There is zero `feTurbulence`.

**`bespoke-3d` (main).**

- The inline card is an Archetype D plaque. Dice and coin get a felt tabletop (`--dna-felt-bg`, inset
  shadow). The lighter and compass get brushed brass (`--dna-brass-accent`).
- New `plaque.ts` draws crisp SVG die faces (1–6 pips, lacquer-red ace) and an animated flame on the
  lighter. The `[1, 1]` pill stays on one line and the outcome sits on an italic second line.
- **Gate 4 WebGL-loss fix:** `dice/high.ts` returns `lost: true` when the lease is already lost, or
  when the context dies while dice are still in flight. `index.ts` then replays the same scripted faces
  through `playDiceLite` (550 ms SVG tumble) at once, instead of 3 s of blank card. Tested with a
  mocked lost stage: dice appear before any clock time passes.
- New `canvas25d.ts` adds `spectacle: 'heirloom-coin' | 'desk-compass'`. The coin does 4–5 half-turns
  over 1.6 s (≤ 1.6 Hz) on a toss arc. The needle uses damped `e^(-t/0.55)·cos(2π·1.1t)`. Both are
  static at once in Calm/reduced and use zero WebGL.
- Preview blueprints live in `blueprints/batch-d-grounded.ts` (`GROUNDED_3D`). They are deliberately
  **not** in the 28-starter catalog: Writer and smoke counts stay stable, and OVERHAUL-05 adds them.
- Emoji removed from the batch-d exports (`🔥`, `⚀`).

**Reader.**

- `dna-apply.ts#bookDna` is now async. Full DNA objects resolve with no registry. Archetype-id
  shorthands and fallbacks `import('@kn/core/dna/archetypes')` as their own 2.4 KB lazy chunk.
- `blueprint-host`, `reading` and `preview/view` all await it.
- New sandbox sheets: `?sheet=arch|speculative|grounded` (`sandbox/sheet-04b.ts`).

**Writer (Worker 2).**

- The Studio has a 3-segment `Core (6) | Genre (8) | Grounded (8)` tablist. It defaults to the current
  preset's category, and each card shows 3 swatches plus a subtitle.
- The Saved toast is pinned over the bottom of the screen for 2 s. I moved it from the end of the
  scroll after shot review: it was invisible when Save was tapped in the header.
- New pure helpers with unit tests: `dna-categories.ts`, `timed-flag.ts`, and `patchOrnamentRadius`
  (drops `radiusPx`).
- `toolbarBottomPad` adds +8 dp on Android when the keyboard is closed.
- `use-preview-payload` skips the ~1 MB legacy HTML read on Android while the asset WebView is on.
- New `{en,tr,es}-dna-presets.ts` files carry the localized labels.

**Max touched source file: 243 lines** (`tactile-reveal/index.ts`). Every new or modified file is ≤ 250.

## 2. Design decisions & trade-offs

| Topic                     | (a) Chosen                                                            | (b) Rejected & why                                                                                                                                  | (c) Reversibility  |
| ------------------------- | --------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------ |
| Registry out of reader JS | Async `bookDna`; registry only behind `import()` for id shorthands    | Static import in `dna-apply` (+2.4 KB to a chunk every chapter opens); inlining full DNA objects into every published chapter (bigger payloads now) | High: one function |
| Surface materials         | 15 canonical generators shared by 22 DNAs                             | 22 per-DNA tiles: near-duplicates (parchment ≈ dark-academia) and 7 more draw paths                                                                 | High: add a case   |
| File splits               | core 3+1 registry files; ornaments 3 files; tiles 2 files             | One registry or ornament file (blows 250 lines; merge conflicts for the parallel workers)                                                           | High               |
| fog-wipe                  | Canvas `destination-out`, 22 px brush, 6×6 coverage grid, ≥ 35 % snap | CSS `mask-image` + pointer paint (no coverage measure; janky mask repaints on low-end Android)                                                      | Medium             |
| WebGL loss                | Immediate lite replay of the same faces                               | Hold and retry on `webglcontextrestored` (unbounded wait, the original Gate 4 bug)                                                                  | High               |
| `radiusPx`                | Optional field next to the coarse step                                | Replacing `Radius` with px (breaks stored books and the Writer chip UI)                                                                             | High               |

## 3. Honest self-critique

- **Fixed during QA, not by the spec:**
  - The dossier folder tab first overlapped the case title. It now protrudes above the card.
  - The brass plaque inherited the base 128 px `background-size`, which made a visible checker. Fixed.
  - The `serif-slab` stack fell back to Courier New on Windows, so Field Journal read as monospace. Fixed in core and the Writer.
- **Felt vs surface:** in dark mode the felt plaque reads only slightly deeper than the surface. It is
  physical rather than dramatic, and it may want ~0.03 more lightness separation.
- **Dice badge at 360 dp:** the `[1, 1]` pill wraps below "2× D6 Ivory settle on". The pill itself
  never breaks, but the sentence does.
- **Gaps against the brief (Worker 1):**
  - The cipher has no "Decode" pill. It still auto-decodes on trigger, because the pill would change
    trigger semantics.
  - particle-field has no new depth layers.
  - tactile-reveal reduced still mounts already revealed (existing tests require it). fog-wipe does
    switch live to a plain button when the tier drops.
  - frame-hud has no docket/pager layout to restyle.
- **Legacy cyber-brackets:** the mid-edge ticks still render on Noir Rain diegetic cards. That is
  intended, but it is the boxiest remaining look.
- **Chip rows:** 24 grammars make ~12 chip rows in Writer fine tuning; a grouped picker is future polish.
- **Light mode:** the 22×2 contrast suite passes. Low-chroma Grounded light cards (Literary Folio,
  Domestic Tension) are the quietest pair in the matrix.

## 4. Cohesion & craft audit

- **Shot 01:** the 4 archetypes read distinctly on Noir Rain:
  - A: instruments with tinted headers, status dots and 16-cell gauges.
  - B: paper with a folder tab, deckle and rules, and an envelope with a wax seal.
  - C: no boxes at all (rail, superscript pill, alternating POV lanes, feathered petals).
  - D: an EQ strip plus felt, coin and brass plaques.
  - The gate measured `[3,3,4,4]` cards per archetype, 0 brackets on paper and 0 frameless borders.
- **Shots 02 / 03:** the same two blueprints differ per DNA in palette, type triad, corner grammar
  (seal-fret squares, occult double, folio diamond, crop marks) and tile.
- **Shot 05:** the Studio feels organised. There are 8 cards per tab, three 48 dp tabs, and the toast
  is visible at any scroll position.

## 5. Metrics & verification matrix

- **Reader initial JS: 12.0 KB gz** (≤ 13.0 ✓; was 11.3 at 04A).
  - The +0.7 KB comes from modulepreload regrouping of shared tiny chunks (styles/dom/tier-bus) now
    that the sandbox has a second sheet module. `main` itself is unchanged.
  - `ARCHETYPES` is absent from every initial chunk and from `dna-apply` (grep: 0 hits). It only
    appears in `lazy/archetypes-*.js` and the sandbox sheet chunk.
  - zod: none.
  - three/cannon (`dice-mesh` 133.8, `high` 25.4 KB gz) is imported only by bespoke-3d ✓.
- Lazy chunks (KB gz): tactile-reveal 4.5 · telemetry-meter 3.9 · audio-bed 2.8 · audio-stinger 2.8 ·
  text-alchemy 2.7 · chat-thread 2.5 · frame-hud 2.4 · particle-field 2.4 · artifact-doc 2.3 · kinetic-prose
  2.3 · screen-fx 2.2 · margin-note 2.0 · spatial-layout 1.9 (all ≤ 6 ✓) · bespoke-3d 4.6 · dna-apply 6.6 ·
  archetypes 2.4.

- `dna.test.ts`: **44/44** DNA×theme checks (WCAG ≥ 4.5 / |Lc| ≥ 60 body; ≥ 3 / ≥ 45 accents). Grounds
  checked: bg, surface, surface-alt, paper and felt. The existing 2,880-case fuzz is also green.
- `i18n`: 571 keys per locale (en = tr = es). `i18n-parity.test.ts` is green.
- `qa-shots-04b.mjs` gates: 13/13 ✅.
  - 7 sheet loads, all 360 px clean: arch ×2, speculative ×2, grounded ×2, and the archetype facts.
  - Chrome Tide: 4 EQ bars and the felt plaque.
  - Studio tabs 6/8/8 and the Saved toast.
  - tr and es Studio zero overflow.
  - Zero console or page errors.
- Final `qa-runner` sweep: `pnpm check` **137 files / 1395 tests ✅**; `pnpm build` budget OK; `smoke.mjs`
  31 ✅ / 0 ❌, bespoke-3d ×20 High "No leaks after 20 runs", 0 console errors (591 s);
  `writer-shots.mjs` **178 ✅ / 0 ❌** (incl. smoke-publish, tablet, OV01/02/02A packs) after updating
  the OV03 assertion that pinned Noir Rain's old condensed display face (the 04B matrix makes it
  `serif-editorial`); `i18n-parity` 11/11 ✅.

## 6. Visual evidence (`qa-shots-overhaul04b/`, git-ignored, attached in the reply)

| Shot                                  | What to scrutinise                                                                                                |
| ------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `01-four-archetypes-craft-360px.png`  | Folder tab protruding above the dossier; diary rules locked to 28 px with the margin line at 26 px                |
| `02-speculative-8-dna-matrix.png`     | Xianxia seal-fret corner squares vs Cosmic Eldritch occult double rule                                            |
| `03-grounded-8-dna-matrix.png`        | Literary Folio colophon diamond and borderless sides; Clinical Chart 3 px accent top rule                         |
| `04-chrome-tide-upgraded-preview.png` | Full-width KESTREL-9 rows (sender on row 1, text on row 2); Reduced shows settled SVG dice with a red ace on felt |
| `05-writer-22-dna-studio.png`         | Genre and Grounded tabs with 3 swatches per card; the pinned "Book style saved" toast                             |

## 7. Ready for OVERHAUL-05

- 22 DNAs, 24 ornament grammars, 15 tiles and the 4-archetype law are locked behind typed unions plus
  contrast and unit gates. Factory blueprints only choose an `archetype`-aware engine and a DNA.
- `bespoke-3d` exposes `heirloom-coin` and `desk-compass` (`GROUNDED_3D` previews) for the Batch 3
  Historical and Campus blueprints, at zero extra WebGL weight.
- `@kn/core/dna/archetypes` is a clean lazy subpath, so signed R2 genre packs can ship DNA ids or full
  objects without touching reader initial JS.
