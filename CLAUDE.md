# CLAUDE.md — Engineering Constitution & Guardrails (v1.0)

> Read this file before editing code. Domain-specific rules live in `.claude/rules/`
> (`android-release.md`, `engines-dna.md`, `handoff-protocol.md`).

## 1. Core Mandate & Never-Build Boundaries

- **Strictly linear stories:** `Book → Part → Chapter → Block` across three apps (`apps/writer`,
  `apps/reader`, `apps/publish-api`) and two packages (`packages/core`, `packages/engines`).
- **Never build:** branching narratives/choices, scripting/state flags, combat/inventory/minigames,
  rhythm/DSP audio, desktop web Studio IDE, node-based shader graphs, custom author markup, or
  mandatory reader logins.
- **Explicitly allowed:** LitRPG static display panels and declarative multi-view windows (`views[]`,
  `pages[]`, tap-to-reveal) that never alter later prose.
- **Cues are data:** new cues are blueprints in `scripts/gimmick-factory/`, not new engines.
  `apps/writer` never imports Three.js, physics, GLSL, or Web Audio.

## 2. Hard Technical Invariants

- **Core lock:** `packages/core/` is frozen after `OVERHAUL-07C-1` unless explicitly authorized by the
  active directive (`git diff main -- packages/core`).
- **Source hygiene:** target `<= 250` lines, hard cap `300`, `strict: true`, zero `any`, ESLint `0`
  warnings. Writer UI uses Folio tokens and Feather icons via `@expo/vector-icons` only.
- **Reader budget:** initial JS `<= 10.0 KB gz` target (`13.0 KB gz` hard cap), zero `zod`,
  `@noble/*`, or `.knpack.json` in `apps/reader/dist`. See `.claude/rules/engines-dna.md`.
- **Android release:** Android-only v1.0, API 36, `62/62` 16 KB `.so`, `pnpm android:apk`. See
  `.claude/rules/android-release.md`.
- **Sequential Windows execution:** never run Vitest, Playwright, Gradle, or the Android emulator
  concurrently. Pass `NODE_PATH="$(npm root -g)"` for global Playwright.
- **Exclusions:** never read or commit `pnpm-lock.yaml`, `**/dist/**`, `**/android/build/**`,
  `**/android/.gradle/**`, `apps/writer/android/`, `debug-audit/`, `handoff-out/`, `qa-shots*/`,
  `reader-preview.html`, `.agents/plugins/`, or keys (`*.knkey`, `*.key`, `*.pem`, `.env*`).

## 3. Gates, Deviation Check & Voice

- **Gates:** `pnpm check` · `pnpm build` · `pnpm factory:critic:static` · `pnpm factory:verify` ·
  `pnpm handoff:packet`. Redirect noisy logs to `%TEMP%` and inspect summaries/errors only.
- **Deviation Check:** pause and present a `<= 15`-line Deviation Check before rewriting broad code
  on unexpected schema conflicts, native crashes, or visual collisions.
- **Editorial Voice:** concrete over poetic; no poetic triplets; 3–6 word Settings subtitles;
  actionable status only; blank chapters show a clean live cursor.
- **Handoffs:** follow `.claude/rules/handoff-protocol.md` (uncapped Two-Tier + Verification Boundary).
