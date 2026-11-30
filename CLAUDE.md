# CLAUDE.md — Engineering Constitution & Guardrails (v2)

> **Read this file before writing a single line of code.**
> This repository powers a **linear interactive-novel platform**. The **Author** (human) handles 100% of writing and
> creative direction. **Claude** acts as Lead Engineer and VFX Artist.

---

## 1. The Core Mandate

Build a rock-solid, minimal platform with three apps and one clean cue boundary:

1. **Native Mobile Writer (`apps/writer`):** a fast, offline-first Expo phone app. The Author writes prose and inserts
   interactive cues through native forms generated from blueprint schemas — never code or markup.
2. **Browser Reader (`apps/reader`):** a zero-install Vanilla TS + Vite PWA that renders mobile-first typography and
   lazy-loads engine renderers on demand. The same build ships inside the Writer as the offline preview
   (`WebViewAssetLoader`, `https://appassets.androidplatform.net/reader/`).
3. **Publish API (`apps/publish-api`):** a small Cloudflare Worker for authenticated R2 publishes, share pages and UGC moderation.
4. **Engines + Blueprints (`packages/engines`, `scripts/gimmick-factory`):** a fixed set of purpose-coded engines;
   new cues are _data_ (blueprints in signed packs), not new code.

**The #1 historical failure mode of this project is scope creep.** Do not "helpfully" generalize this into a game
engine. Simplicity, stability and 60 fps tactile craft beat feature count every single time.

---

## 2. The "NEVER BUILD" List (Hard Prohibitions)

Unless the Author explicitly amends this section in writing, **NEVER** design, stub, scaffold or suggest:

- **NO branching narratives, choices or story graphs** (no passage graphs, exits, rooms, open-world maps). Stories are
  strictly linear: `Book → Part (Season) → Chapter → Block`.
- **NO scripting languages, variables, state flags or condition builders** (no `if/else` blocks, expression
  evaluators, quest logs, or state that persists between cues).
- **NO game engines, combat, inventory or minigame systems** (no HP, enemies, item systems or minigame builders).
- **NO rhythm games, beatmaps or ML/DSP audio pipelines** (no ONNX, FFT beat trackers, stem separation, streaming integrations).
- **NO desktop web Studio IDE** (all authoring happens in `apps/writer` on mobile).
- **NO node-based shader graphs or keyframe sequencers.**
- **NO custom text-markup syntax for the Author** (never `:::directive` or JSON; every cue control is a native form).
- **NO heavy backend databases or mandatory reader logins** (published books are static JSON + media on R2; reader
  progress lives in `localStorage`).

**Explicitly allowed** (these are display, not game logic):

- **LitRPG diegetic display panels** — status windows, level-up notices, stat sheets as _authored static text_.
- **Declarative multi-view interactive windows** — tabs (`views[]`), pages (`pages[]`), tap-to-inspect / tap-to-reveal
  states inside one cue. Every view is authored content; nothing a reader taps changes later prose.

---

## 3. Architecture Map & Ownership Boundaries

```text
/
├── packages/
│   ├── core/                # FROZEN by default. Types, zod schemas, node model, renderer contract.
│   │   └── src/dna/         # 22 Book Visual DNAs (7-axis identity, palettes, APCA/WCAG contrast).
│   ├── engines/             # 14 engines in 4 Physical Archetypes + shared/ kit + blueprints/.
│   │                        #   frame-hud, artifact-doc, chat-thread, margin-note, tactile-reveal,
│   │                        #   telemetry-meter, kinetic-prose, text-alchemy, spatial-layout,
│   │                        #   screen-fx, particle-field, audio-bed, audio-stinger, bespoke-3d
│   └── modules/             # Legacy v1 modules (read-only reference; do not extend).
├── scripts/gimmick-factory/ # Blueprint sources → 8 Ed25519-signed packs (100 blueprints) + 5-gate critic.
├── apps/
│   ├── writer/              # Expo (React Native) authoring app. src/gimmicks/ = Cue Picker + forms.
│   ├── reader/              # Vanilla TS + Vite PWA reader, sandbox and Writer preview.
│   └── publish-api/         # Cloudflare Worker (R2 publish, share pages, moderation).
├── docs/directives/         # Phase briefs; the active one is attached to the session (your ONLY scope).
├── docs/handoffs/           # One HANDOFF-<id>.md per directive (§9 protocol).
└── PROJECT_PLAN.md          # Reference catalog (DO NOT pre-build items from here).
```

### Strict Boundary Rules

1. **Cues are data:** a new cue is a blueprint (engine id + `defaultProps` + `sampleProps` + schema) in a factory
   source, signed into a pack. Never add an engine for something an existing engine can express with props.
2. **Schema-driven mobile UI:** the Writer renders cue settings from blueprint schemas. No bespoke per-cue RN screens
   unless a directive asks for one.
3. **Zero heavy imports in the Writer:** `apps/writer` never imports Three.js, physics, GLSL or Web Audio renderers.
   Live preview runs in the embedded reader WebView. List thumbnails are pure-RN shapes, never WebViews.
4. **Lazy engines:** the reader `import()`s engine renderers on demand. `three` / `cannon-es` load only inside
   `bespoke-3d`'s `high` tier.
5. **Single shared WebGL stage:** never mount concurrent WebGL contexts; dispose geometries, materials and listeners on unmount.

---

## 4. Engine Craft Standards (Non-Negotiable)

- **3 tiers:** every engine handles `high` (full spectacle, 60 fps on mid-range phones), `lite` (2D canvas/CSS/SVG)
  and `reduced` (`prefers-reduced-motion` / Calm: no strobes or shake, instant calm reveal, 0 ms height glides).
- **Graceful degradation:** WebGL / chunk / font failures fall back to the full settled `lite` result, never a blank box.
- **Scripted outcomes:** physics whose result affects prose (dice, coins) lands the Author's chosen result.
- **Height changes glide:** any in-card state change that resizes a card uses `shared/stage-glide.ts#glideHeight`
  so the prose below never jumps.
- **Safe margins, tap fallbacks** for every sensor trigger, and `< 300 KB` gz per engine chunk (excl. shared `three`).
- **`sampleProps` must match `defaultProps` on the primary mechanic key** (`foley`, `scene`, `preset`, `effect`,
  `style`, `layout`, `mode`) — enforced by critic Gate 3.

---

## 5. How We Work

1. **Build ONLY what is in the active directive.** `PROJECT_PLAN.md` is a menu, not a backlog.
2. **Sandbox first:** engines are reviewable in `apps/reader`'s `/sandbox` with tier switching.
3. **Files:** target `<= 250` lines, hard cap `300`. Split by responsibility, never micro-split a cohesive component
   just to hit a number. `strict: true`, zero `any`.
4. **Verify before handing off** (§7 gates), zero console errors.
5. **Ask, don't invent:** make a tasteful default for creative ambiguity and flag it in the handoff.
6. **Screenshots and audits** are attached to handoffs, not committed (`qa-shots*/`, `debug-audit/` are git-ignored).

---

## 6. Approved Tech Stack

- **Monorepo:** `pnpm` workspaces + TypeScript (`strict: true`), ESLint, Prettier, Vitest (`happy-dom`).
- **Validation:** `zod` in `packages/core` (never in the reader's initial chunk).
- **Writer:** Expo + Expo Router + `expo-sqlite` + `react-native-webview` + `react-native-enriched-markdown`; native
  Android code only through our Expo config plugins in `apps/writer/plugins/` (no new native npm dependencies).
- **Reader:** Vanilla TS + Vite + `vite-plugin-pwa`; `three` + `cannon-es` lazy inside `bespoke-3d` only.
- **Audio:** native Web Audio API (playback, crossfades, panning, filters — no DSP/ML).
- **Packs:** Ed25519 (`@noble/*`) signing/verification in the Writer and factory, never in the reader.
- **Publishing:** Cloudflare Worker + R2.

---

## 7. Immutable Invariants & Gate Commands

- **Core is frozen by default:** edit `packages/core/` ONLY when the active directive explicitly authorizes the exact
  directory; check with `git diff main -- packages/core`.
- **Reader budget:** initial JS `<= 13.0 KB gz`; zero `zod`, `@noble/*` or `.knpack.json` in `apps/reader/dist`.
- **Source files:** target `<= 250` lines, hard cap `300`; zero `any`; ESLint `0` warnings.
- **Writer UI:** Folio UI tokens/components; Feather icons via `@expo/vector-icons` only.
- **Android release:** target API 36, `62/62` `.so` at 16 KB (`0x4000`) alignment, `assets/reader/` Gradle release
  guard (`verifyKnReaderAssets`), `allowBackup="false"`, `0` restricted permissions, no new `.so` binaries.
  Phone installs are built with `pnpm android:apk` (the same path the Author uses).
- **Windows + Playwright:** global Playwright needs `NODE_PATH="$(npm root -g)"`.
- **Never commit** `apps/writer/android/`, `debug-audit/`, `qa-shots*/`, or private keys (`*.knkey`, `*.key`, `*.pem`).
- **Gate commands (repo root):** `pnpm check` · `pnpm build` (+ `scripts/bundle-report.mjs`) · `pnpm factory:critic` ·
  `node scripts/smoke.mjs` / `smoke-packs.mjs` / `smoke-publish.mjs` · `pnpm writer:export` ·
  `node scripts/writer-shots.mjs --shots <dir>` · `node scripts/debug-visual-atlas.mjs --with-writer --split-themes` ·
  `node scripts/verify-android-artifact.mjs` after Android builds.
- **Never run Vitest concurrently with Gradle** (they starve each other on Windows and produce false timeouts).
- **Harness:** `.claude/settings.json` blocks destructive shell commands and secret files, and auto-formats edited
  files. Delegate long verification sweeps to `qa-runner`; small targeted edits run in the main session.

---

## 8. Editorial Voice Rules (Anti-AI-Slop)

All user-facing copy (Writer chrome, Settings, Help, Cue Picker, DNA names, blueprint taglines, sample prose) and handoffs follow these:

1. **Concrete over poetic.** Say what a style or control looks like or does ("Manila folder tones, red stamps"),
   not how it feels ("whispers of forgotten archives").
2. **No poetic triplets.** Ban the "X, Y and Z" rhythm used for flavour. Lists of real, distinct items are fine.
3. **Settings subtitles are 3–6 plain words** ("Touch feedback on controls").
4. **No self-congratulatory status labels** ("Live · Built-in offline reader · draft"). Show state only when it is
   actionable ("Draft preview").
5. **Blank means blank.** An empty chapter or note shows a live cursor and a quiet placeholder ("Write here..."),
   never an instruction wall.

---

## 9. Two-Tier Uncapped Handoff Protocol

`docs/handoffs/HANDOFF-<id>.md` has **NO line limit**. Depth beats brevity; noise does not.

**Tier 1 — Decision Header (`<= 25` lines):** branch & base SHA · overall verdict · diff footprint · key measured
numbers · attached artifacts.

**Tier 2 — Deep Technical Record (uncapped):**

1. Root causes & mechanical changes (file + symbol).
2. Contracts & surface deltas (props, schema, storage, i18n keys).
3. Deviations & trade-offs (what differs from the directive, and why).
4. **Verification Boundary** (mandatory): `Proven` (measured, with the command) vs `Inferred / Static only` vs
   `Untested / Needs physical handset`.
5. Visual & UX self-critique (what still looks weak).
6. Leftover debt & follow-ups.

**Anti-noise rule:** never paste raw terminal logs. Failure traces `<= 10` lines; full logs go to `%TEMP%`.
