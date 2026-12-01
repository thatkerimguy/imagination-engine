# Engines, Reader & Book Visual DNA Rules

- **Reader Initial JS Budget:** Target **`<= 10.0 KB gz`**, hard cap **`13.0 KB gz`** enforced by
  `scripts/bundle-report.mjs`. Every non-3D engine chunk must stay `<= 6 KB gz`.
- **Forbidden Reader Imports:** Zero `zod`, `@noble/*`, or `.knpack.json` in `apps/reader/dist`.
  Reader validates with `@kn/core/guard` and `@kn/core/dna` / `@kn/core/gimmicks` zero-dep guards.
- **Lazy 3D Isolation:** `three` and `cannon-es` may only be reachable via `bespoke-3d`'s lazy
  `high` chunk. Never mount concurrent WebGL contexts; use `shared/webgl-stage.ts` and dispose all
  geometries, materials, textures, and listeners on unmount.
- **Fast Mobile WebGL:** Do not use `PMREMGenerator` or `RoomEnvironment` in `bespoke-3d`; use
  lightweight `HemisphereLight` + `DirectionalLight` and render a resting inline SVG/Canvas plaque
  from Frame 0 with `data-settled="true"` once settled.
- **3-Tier Craft & Height Glide:** Every engine supports `high` (60 fps), `lite` (2D/SVG/CSS), and
  `reduced` (Calm: no strobe/shake, instant reveal, `0 ms` glide). In-card height changes must use
  `shared/stage-glide.ts#glideHeight` with viewport-following scroll.
- **Decoupled DNA Contract:** `BookVisualDna` supports independent `ground` (paper stock + dark
  lightness floor), `accent`, and `felt` (`'baize' | 'slate' | 'walnut'`) tokens. Body ink passes
  WCAG `>= 4.5:1` / APCA `|Lc| >= 60`; UI accents pass `>= 3:1` / `>= 45` across all grounds.
- **Sample Parity:** `sampleProps` must match `defaultProps` on primary mechanic keys (Gate 3).
