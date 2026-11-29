# HANDOFF — OVERHAUL-05A: Visual Bugfix Sweep & Gate 5 Geometry Hardening

Branch: `feat/overhaul-05-gimmick-factory-r2-packs` (pre-merge patch; no new branch, not merged).

## 1. 10-Bug Fix Ledger

| #   | Bug                                                                                 | Files touched                                                                                                                                                                                                                                                                | Locked by                                                                                |
| --- | ----------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| 1   | `artifact-doc` stamp colliding with titles (jade slip, docket, broadsheet, tickets) | `artifact-doc/index.ts`, `artifact-doc/styles.ts` — stamp now lives in an in-flow `__head` grid (`minmax(0,1fr) auto`, `--nostamp` single column); `position:absolute` + ticket/dossier padding hacks removed                                                                | Gate 5 rule (a) stamp∩heading/ref/meta; `visual-05a.test.ts`                             |
| 2   | `foia-memo` giant block redaction                                                   | `text-alchemy/redact.ts`, `text-alchemy/styles.ts`, `pack-mystery-noir/part-a.ts`                                                                                                                                                                                            | Gate 5 rule (b) display + height; `visual-05a.test.ts`                                   |
| 3   | Medieval drop cap on LitRPG `quest-decree`                                          | `frame-hud/styles.ts` (drop cap only on `[data-archetype=artifact][data-layout=decree]`), `pack-litrpg-system/part-a.ts` (`decree` → `system`)                                                                                                                               | `visual-05a.test.ts` (CSS selector scope)                                                |
| 4   | Hardcoded `AES-Q ENCRYPTED` in Xianxia telepathy                                    | `chat-thread/index.ts` (meta rendered only when named; no `'open'` default), `speculative-kit.ts` (`TELEPATHY_FIELDS`: Channel seal `jade`/`none`), `pack-fantasy-myth/part-a.ts`; telepathy lanes follow `data-side` (left / right / centred system) instead of list parity | Gate 3 sci-fi copy-leak guard; `visual-05a.test.ts`                                      |
| 5   | Inconsistent reward header stacking (`dungeon-loot-reveal`, `class-title-unlock`)   | `frame-hud/index.ts`, `frame-hud/styles.ts` — ceremonial layouts (bounty/tarot/decree) emit eyebrow → title → badge row; system/terminal keep badge inline-right in the top bar; tarot `order:-1` removed                                                                    | `visual-05a.test.ts` (DOM order)                                                         |
| 6   | `audio-bed` "sound / off" split                                                     | `audio-bed/index.ts`, `audio-bed/styles.ts` — `__label` (flex 1, min-width 0) + `__status` (`nowrap`) beside the EQ                                                                                                                                                          | Gate 5 rule (c) single-line status; `visual-05a.test.ts`                                 |
| 7   | Blue outgoing SMS bubbles on warm sepia                                             | `chat-thread/styles.ts` — `color-mix(in oklch, accent 22%, surface-alt)` + 46 % accent border + `--dna-ink` text (`--dna-accent-soft` fallback)                                                                                                                              | `visual-05a.test.ts` (CSS)                                                               |
| 8   | Cue Picker clipped genre bar                                                        | `CatalogChips.tsx` (single `flexWrap` grid, overflow chips join it via `display:contents`, More/Less 44 dp + hitSlop), `catalog-model.ts` (`PRIMARY_GENRES` 6 → 4), `catalog.test.ts`                                                                                        | qa-shots-05: All / Favorites / More inside sheet rect + all 11 expanded chips            |
| 9   | LIVE BOOK PREVIEW prose truncated                                                   | `dna-preview.tsx` (no `numberOfLines`, 12.5/17)                                                                                                                                                                                                                              | qa-shots-05: 0 clipped `dna-preview-prose-*`                                             |
| 10  | `Cozy Botanical` subtitle `…`                                                       | `{en,tr,es}-dna-presets.ts` (strings from the brief), `dna-presets.tsx` (`dna-sub-*` testIDs)                                                                                                                                                                                | qa-shots-05: 0 truncated subtitles across Core / Genre / Grounded at 390 dp; i18n parity |

Detail on #2: `display:inline` on the old `<button>` was cosmetic only, because a button always
lays out as inline-block. That is why multi-word bars became a 3-line box. Bars are now
`span[role=button][tabindex=0]` with Enter/Space/click activation, `box-decoration-break:clone`,
and `aria-pressed` and the `.kn-e` specificity unchanged. The foia line now reads
`TO: [[Deputy Dir. K. Morrow]] — RE: … Informant [[H. Vance]] … [[Pier 4 Escrow Vault]].`

## 2. Gate 5 & Pack Re-Sign Proof

- `pnpm factory:sign -- --dev-key` re-signed the 3 changed packs (fantasy-myth, litrpg-system, mystery-noir). The signer is deterministic, so the other 5 kept identical bytes. `manifest.json` lists 8 packs.
- `pnpm factory:verify`: **8/8** Ed25519 `dev-2026-01` verified, sha256 ok.
- `pnpm factory:critic`: Gates 1–4 **100/100**, 0 failing. Gate 5 **200/200** renders (dark + light) with **0 problems**. 40 of those renders carry stamp / redaction / audio targets and passed the new geometry rules.
- Gate 5 negative proof: I temporarily restored `position:absolute` stamps and `inline-block` bars, rebuilt and re-ran the critic. Gate 5 then failed on `police-dossier`, `inscribed-jade-slip`, `court-docket-update`, `broadsheet-clipping`, `crew-boarding-pass`, `water-ration-chit` (stamp overlaps) and `foia-memo` / `redacted-file` / `black-box-redaction` (bar display). The fixes were then restored, and the build and critic were re-run green.
- Gate 3 negative proof: an `ENCRYPTED` channel in `sect-telepathic-chat` fails with `G3: sci-fi copy (AES-Q / ENCRYPTED) leaks into props` (reverted).
- Reader initial JS: **12.0 KB gz** (≤ 13.0). Zod in reader chunks: none. No pack JSON or `@noble` in `apps/reader/dist`. three/cannon stay bespoke-3d-only.
- `packages/core`: 0 edits in this patch. No native `.so` or Android manifest changes.

## 3. Final Sweep Metrics

| Command                            | Result                                                                                                                             |
| ---------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm check`                       | tsc ×3 clean · ESLint 0 warnings · Vitest **140 files / 1425 tests** passed (new `visual-05a.test.ts`, 8 tests; i18n parity green) |
| `pnpm build` + `bundle-report.mjs` | OK, 12.0 KB gz initial                                                                                                             |
| `pnpm build:preview-bundle`        | 238.5 KB gz, zero network fetches                                                                                                  |
| `node scripts/smoke.mjs`           | exit 0 · **31 ✅ / 0 ❌**                                                                                                          |
| `pnpm writer:export`               | exit 0                                                                                                                             |
| `node scripts/writer-shots.mjs`    | exit 0 · **178 ✅ / 0 ❌**                                                                                                         |
| `node scripts/smoke-publish.mjs`   | exit 0 · **32 ✅ / 0 ❌**                                                                                                          |
| `node scripts/qa-shots-05.mjs`     | exit 0 · **13 ✅ / 0 ❌**, 0 page/console errors                                                                                   |

Note: `smoke.mjs`, `writer-shots.mjs` and `smoke-publish.mjs` resolve Playwright only locally, so
they were run with `NODE_PATH="$(npm root -g)"`. The critic and qa-shots fall back to the global
install on their own.

## 4. Fresh Uncropped Screenshots (`qa-shots-overhaul05/`, git-ignored, attached)

The stitcher now lives in `scripts/lib/qa-stitch.mjs`. The canvas is Σ scaled panel widths + (n−1)·gap + padding, taken from the decoded PNG IHDR sizes. It throws if the content is wider than the canvas.

1. `01-contact-sheet-speculative-packs.png` (2945×1432): full LitRPG dark + Fantasy light sheets, uncropped. It shows quest-decree as a clean system panel, loot and class cards in eyebrow → title → badge order, FORBIDDEN beside the jade-slip title, JADE TRANSMISSION telepathy lanes, and "sound off" on one line.
2. `02-contact-sheet-grounded-packs.png` (4874×1432): all three sheets uncropped (Mystery dark, Literary light, Historical dark). Stamps (Filed / Members / Admitted) sit beside their titles, and foia-memo bars wrap inline.
3. `03-writer-100-catalog-and-more-genres.png`: wrapped genre grid expanded (11 chips + Less) | FTS "barometer". All, Favorites and More (4) are unclipped.
4. `04-writer-packs-manager-verified.png`: Gimmick packs (Verified) | foia-memo in Live Preview with inline bars.
5. `05-04b-polish-verified.png` (5627×1632, 4 panels): (1) 3-line LIVE BOOK PREVIEW + Cozy Botanical / Dark Academia, untruncated · (2) 3-tab Ornament Picker · (3) grounded light sheet, both rows incl. Literary Folio + Domestic Tension headers · (4) dark felt dice plaque crop.

## 5. Flags / Tasteful Defaults

- The Cue Picker brief asked for "2 balanced rows". At 360 dp the collapsed grid takes 3 rows (All · Favorites · LitRPG / Sci-Fi · Fantasy · Horror / More (4)) with 0 px clipped. Four genres is the most that keeps All and Favorites first without shrinking 44 dp targets.
- Xianxia telepathy field is labelled "Channel seal" (`jade` → JADE TRANSMISSION, `none` → omitted). Other chat packs keep the sci-fi options.
- Stamp tilt changed from −9° to −6° (per the brief). The landing beat (scale 1.4 → 1, 350 ms) is unchanged.
- Existing issue, out of scope: on the sandbox `?sheet=grounded` page, the dossier folder tab slightly covers the dev-only "police dossier" slot caption above it. This is a sandbox label, not reader UI.
