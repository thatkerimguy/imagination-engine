# AGENTS.md — Project Engineering Constitution (v1.0)

> Read this file before editing code. This repository powers a **linear interactive-novel platform**
> (`apps/writer`, `apps/reader`, `apps/publish-api`, `packages/core`, `packages/engines`).

## 1. Core Mandate & Never-Build Boundaries

- **Strictly linear stories:** `Book → Part → Chapter → Block`. Never build branching narratives,
  choices, story graphs, scripting languages, state flags, combat/inventory/minigames, rhythm/DSP
  audio pipelines, desktop studio IDEs, shader graphs, custom author text-markup, or mandatory
  reader logins.
- **Explicitly allowed:** LitRPG diegetic display panels (authored static text) and declarative
  multi-view interactive windows (`views[]`, `pages[]`, tap-to-reveal) that never alter later prose.
- **Cues are data:** new cues are blueprints in `scripts/gimmick-factory/`, not new engine code.
  `apps/writer` renders cue forms from schemas and never imports Three.js, physics, GLSL, or Web Audio.

## 2. Hard Technical Invariants

- **Clean-slate v1.0 `packages/core` schema lock:** `packages/core/` is frozen after `OVERHAUL-07C-1`
  unless the active directive explicitly authorizes edits. Verify with `git diff main -- packages/core`.
- **Source files:** target `<= 250` lines, hard cap `300`. TypeScript `strict: true`, zero `any`,
  ESLint `0` warnings. Split by responsibility, never micro-split cohesive modules.
- **Reader budget:** initial JS `<= 10.0 KB gz` target (`13.0 KB gz` hard cap); non-3D engine chunks
  `<= 6 KB gz`; `three`/`cannon-es` lazy inside `bespoke-3d` only; zero `zod`, `@noble/*`, or
  `.knpack.json` in `apps/reader/dist`.
- **Android-only v1.0 release:** target API 36, `62/62` `.so` at 16 KB (`0x4000`) alignment, zero new
  native npm deps or `.so` binaries, release APK built via `pnpm android:apk` with `SENTRY_*` unset.
- **Sequential Windows execution:** never run Vitest, Playwright/Browser checks, Gradle (`pnpm android:apk`),
  or the Android emulator concurrently on Windows. Run heavy suites strictly sequentially.
- **Playwright on Windows:** pass `NODE_PATH="$(npm root -g)"` when invoking global Playwright.

## 3. Generated-File & Secret Exclusions

Never read, index, or commit: `pnpm-lock.yaml`, `**/dist/**`, `**/android/build/**`,
`**/android/.gradle/**`, `apps/writer/android/`, `debug-audit/`, `handoff-out/`, `qa-shots*/`,
`apps/writer/assets/reader-preview.html`, `.agents/plugins/`, or any private key/keystore
(`*.knkey`, `*.key`, `*.pem`, `*.jks`, `*.keystore`, `.env*`).

## 4. Verification Gates & Deviation Check

- **Standard gates (repo root):** `pnpm check` (`tsc` ×3, `eslint --max-warnings 0`, `vitest run`) ·
  `pnpm build` (+ `node scripts/bundle-report.mjs`) · `pnpm factory:critic:static` ·
  `pnpm factory:verify` · `pnpm handoff:packet`.
- **Deviation Check:** if you hit an unexpected schema conflict, native Android crash, or visual
  collision mid-task, pause and update the active plan with a `<= 15`-line Deviation Check for user
  approval before rewriting broad swaths of code.

## 5. Editorial Voice Rules (Anti-AI-Slop)

1. **Concrete over poetic:** describe what a control or style does, not how it feels.
2. **No poetic triplets:** avoid decorative "X, Y and Z" phrasing.
3. **Settings subtitles:** 3–6 plain words.
4. **Actionable status only:** no self-congratulatory chrome labels; blank chapters stay clean.
