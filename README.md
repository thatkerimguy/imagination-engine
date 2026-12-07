# Kinetic Novel Platform (`imagination-engine`)

Offline-first linear interactive-novel platform (`Book → Part → Chapter → Block`) built around a
calm, literary Android Writer (`apps/writer`), a lightweight PWA Reader (`apps/reader`,
`<= 10.0 KB gz` initial JS), 14 data-driven v2 Story Effect engines (`packages/engines`), 12 Book
Visual DNAs (`packages/core`), and a Cloudflare R2 Publish API (`apps/publish-api`).

Read [`AGENTS.md`](AGENTS.md) / [`CLAUDE.md`](CLAUDE.md) for engineering invariants and
[`docs/ROADMAP.md`](docs/ROADMAP.md) for the active v1.0 milestone plan.

## Commands

```bash
pnpm install
pnpm check                   # tsc (x3) + eslint --max-warnings 0 + Vitest
pnpm build                   # Reader Vite build + bundle-report.mjs budget gate
pnpm factory:critic:static   # Static validation across all 34 Story Effect blueprints
pnpm factory:verify          # Ed25519 pack signature + CC0 audio provenance verification
pnpm smoke                   # Reader Playwright smoke + 42-cell engine x tier leak matrix
pnpm writer:export           # Static Expo Web export -> apps/writer/dist-web
pnpm writer:shots            # Writer phone + tablet Playwright QA suite
pnpm handoff:packet          # Assemble Gen 2 handoff packet in handoff-out/
```

### Android 16 (API 36) Release Builds (Local Gradle, No EAS)

- **Linux:**
  ```bash
  unset SENTRY_AUTH_TOKEN SENTRY_DSN SENTRY_ORG SENTRY_PROJECT
  bash scripts/build-android-apk.sh --abi arm64-v8a --install   # fast single-ABI device build
  bash scripts/build-android-apk.sh                             # universal multi-ABI release APK
  ```
- **Windows:**
  ```powershell
  powershell -ExecutionPolicy Bypass -File scripts/build-android-apk.ps1 -Abi arm64-v8a -Install
  ```
- **Artifact verification (16 KB ELF alignment, `zipalign -P 16`, offline reader assets):**
  ```bash
  node scripts/verify-android-artifact.mjs apps/writer/dist/kinetic-writer.apk
  ```

## Repository Layout

```text
packages/core/               Frozen v1.0 Zod schemas, guards, 12 Book Visual DNAs, renderer contracts
packages/engines/            14 v2 Story Effect engines (3D lazy inside bespoke-3d only) + Layer 2 presets
apps/reader/                 Vanilla TS + Vite PWA Reader, split offline preview, Scene Atmosphere
apps/writer/                 Expo (RN 0.88 / API 36) Writer, SQLite + FTS5, schema cue forms, Play Billing 9.1.0
apps/publish-api/            Cloudflare Worker + R2 publishing, share links, and moderation API
scripts/gimmick-factory/     Blueprint sources, 8 Ed25519-signed packs (34 curated Story Effects), critic gates
scripts/                     Bundle budget, Playwright smoke/QA, Visual Atlas, Android APK/artifact verification
docs/                        Roadmap, directives, active handoffs, and archived v0 docs
```

## Adding a Story Effect

Story Effects are data blueprints in `scripts/gimmick-factory/sources/`, compiled and Ed25519-signed
into `.knpack.json` packs via the gimmick factory. New effects do not require changes to
`packages/core`, `apps/reader`, or `apps/writer` forms.
