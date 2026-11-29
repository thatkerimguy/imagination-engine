# HANDOFF — OVERHAUL-06A: RC Polish & Background Cold-Seed Pre-Warming

Branch `feat/overhaul-06a-rc-polish`, cut from `main` @ `0ccf33f` (OVERHAUL-06 / Gate 5 merged).
Scope: Sections 1–4 of the brief. No `packages/core` edits, no native/Gradle/manifest changes.
Visual proof: `qa-shots-overhaul06a/01-rc-polish-verified.png` (git-ignored, attached).

## Fix ledger

| #   | Area                             | Change                                                                                                                                                                                                                                                                                                                |
| --- | -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Cue Picker header                | `headerTitleKey(route, query)` in `catalog-nav.ts`: an active query shows **Search all gimmicks** / _Tüm efektlerde ara_ / _Buscar en todos los efectos_ on every route. `backAction()`: ← (and hardware back) clears the search first and stays on the exact sub-page. ← is also shown while searching from the Hub. |
| 2a  | Note / Chapter empty state       | `note.untitled`, `editor.blankTitle`, `editor.blankHint`, `editor.blankHintCues` in en/tr/es. `UnifiedBlocks` renders a localized `BlankPage`. `NoteEditor` maps the stored `UNTITLED` sentinel to `t('note.untitled')` for the placeholder and a11y.                                                                 |
| 2b  | Metrics ribbon + analysis drawer | New `{en,tr,es}-metrics.ts` (80–82 lines each): 27 labels + 27 upper-case ribbon shorts, Show/Hide/Customize, picker sheet, group titles, readability band, consensus levels. `METRICS[id].label/.short` are now typed `StringKey`s.                                                                                  |
| 3   | frame-hud bounty / tarot         | Lines: `border-left:none`, centered, `border-top:1px solid var(--dna-rule)` hairlines (first line has none). No `.kn-status-dot` is mounted for ceremonial layouts, and CSS also hides it.                                                                                                                            |
| 3b  | foia-memo `dossier-stamp`        | Stamp tab is `fill=currentColor`, `fill-opacity .18`, `opacity .55`, so it reads as a tinted tab instead of an empty floating box.                                                                                                                                                                                    |
| 4   | Cold-seed pre-warm               | `seedCatalog` now `await yieldFrame()` (`setTimeout 0`) after each `installSignedPack`. `_layout.tsx` starts `ensureCatalogSeeded(repo.db)` after first paint. Full Ed25519 + SHA verification is unchanged.                                                                                                          |

### Deviations / judgment calls (flagged)

- **No `InteractionManager`:** RN 0.88 removed it, so the warm-up uses the repo's existing stand-in `ui/after-interactions.ts` (rAF + 60 ms).
- **Dedupe:** I kept the existing per-DB `WeakMap` memo rather than the brief's reset-on-`finally` pattern. It is stricter: one promise for the app session, cleared only on failure so the next caller retries. A new test proves 3 concurrent calls share it and install the 8 packs exactly once.
- **`growth.test.ts`:** now fakes only `Date` (`toFake: ['Date']`). Faking every timer froze the new per-pack yield.
- **"Untitled note" is localized when displayed, not when stored.** Older untitled notes already saved under that English title still show it in folder lists. Follow-up if wanted.
- **Ribbon "0 px overflow" gate:** it measures label/value clipping against the strip viewport. The strip's existing 20 pt trailing clearance pad always counts in `scrollWidth` (English shows 11 px "overflow" from it too), so measuring raw `scrollWidth` would fail on that pad alone.

## Metrics

| Gate                                    | Result                                                                                                                                               |
| --------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm check`: tsc ×3, ESLint 0 warnings | ✅                                                                                                                                                   |
| Vitest                                  | 1451 / 1452. The one failure is `search-index` `<50 ms` perf; it also fails on clean `main` under full parallel load and passes when run alone       |
| `i18n-parity.test.ts` (en = tr = es)    | ✅ all locale files ≤ 250 lines                                                                                                                      |
| Reader initial JS                       | **12.0 KB** gz (≤ 13.0), zero zod / @noble / pack JSON                                                                                               |
| `factory:verify` / `factory:critic`     | 8/8 packs verified · 200/200 Gate 5 renders, 0 problems                                                                                              |
| `qa-shots-06a.mjs`                      | 19/19 ✅, 0 console/page errors                                                                                                                      |
| Final sweep                             | `smoke.mjs`, `smoke-packs.mjs` (6/6), `writer:export`, `writer-shots.mjs`, `smoke-publish.mjs`, `qa-shots-06.mjs`: all exit 0, 0 console/page errors |
| tr / es ribbon at 360 dp                | 0 px page and column overflow (18 / 21 px to spare)                                                                                                  |
| Insert Cue → Hub (web, pre-warmed)      | 101–136 ms incl. sheet animation (handset number: Step C1 logcat)                                                                                    |
| Touched files                           | all ≤ 250 lines, zero `any`, `git diff main -- packages/core` empty                                                                                  |

## New / changed tests

- `catalog-nav.test.ts`: header flips to "Search all gimmicks" inside Documents & Seals; Back clears the search and keeps the sub-page.
- `catalog.test.ts`: concurrent `ensureCatalogSeeded` calls share one promise; 8 unique pack installs; 100 rows.
- `visual-05a.test.ts`: bounty/tarot have no status dot, use hairline dividers and have no left rail; bar layouts keep the dot.
- `scripts/qa-shots-06a.mjs` (new), plus a "Search all gimmicks" assertion in `qa-shots-06.mjs`.

## Next

Operator runbook §5 (prod-2026-01 key ceremony, optional R2, Android 15 handset check). Nothing in 06A blocks it.
