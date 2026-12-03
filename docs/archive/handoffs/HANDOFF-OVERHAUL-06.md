# HANDOFF — OVERHAUL-06: Multi-Page Cue Picker, Full i18n Sweep, R2/Ed25519 RC Tooling & Android 16 Gate 5

Branch: `feat/overhaul-06-cue-picker-rc-gate5` (cut from `main` @ `e851899`, after the 05 / 05A PRs merged).
Execution: main Opus (Phase A contracts, Phase C tooling, release build, Gate 5) · 2 parallel Sonnet builders
(W1 Cue Picker UI, W2 i18n) · `qa-runner` sweep. `packages/core`: **0 edits**. No new deps, no new `.so`.

## 1. Contracts

```ts
// apps/writer/src/gimmicks/effect-families.ts — 6 families, all 14 engines, each exactly once (tested)
type EffectFamilyId = 'panels' | 'documents' | 'messages' | 'prose' | 'atmosphere' | 'audio3d';
EFFECT_FAMILIES: panels[frame-hud] · documents[artifact-doc, tactile-reveal] · messages[chat-thread]
  · prose[text-alchemy, kinetic-prose, margin-note, spatial-layout]
  · atmosphere[telemetry-meter, particle-field, screen-fx] · audio3d[audio-bed, audio-stinger, bespoke-3d]
familyOfEngine(e) → id (unknown future engines → 'prose') · familyCounts(rows) · unmappedEngines() === []

// apps/writer/src/gimmicks/catalog-nav.ts — pure, no React
type CatalogRoute = { page: 'hub' }
  | { page: 'genre'; genre: string; familyFilter?: EffectFamilyId }
  | { page: 'family'; familyId: EffectFamilyId; categoryFilter?: 'all' | 'speculative' | 'grounded' }
  | { page: 'favorites' } | { page: 'recent' } | { page: 'all' };
GENRES_BY_CATEGORY = { speculative: [litrpg, scifi, fantasy, horror], grounded: [mystery, historical, literary, romance] }
defaultCategory(novel.visualDna) · routeQuery(route, favs, recent) → CatalogQuery | null · filterForRoute
withSubFilter / subFilterOf / hasSubFilter · orderByIds · familiesInRows · recallRoute / rememberRoute
```

```text
provision-prod-key.mjs --out <path outside repo> [--key-id prod-2026-01]
  → node:crypto 32-byte seed, written mode 600 with flag 'wx'; refuses: no --out, inside cwd / repo root /
    git toplevel, existing file. Never prints the seed. Prints the pack-keys.ts line + one-line sign command.
upload-r2.mjs [--apply --bucket <b>] [--prefix packs/v2/] [--allow-dev-key]
  → verifyDist() first (abort on any sig/sha/bytes failure) → plan (8 packs immutable, manifest.json LAST
    max-age=300) → dry run by default; --apply = `wrangler r2 object put`; dev-signed packs refused w/o flag.
smoke-packs.mjs [--serve] → vitest scripts/lib/smoke-packs.test.mjs over a real 127.0.0.1 HTTP bucket
  (lib/pack-server.mjs) through the Writer's own r2-client + CatalogRepository, mirrored into node:sqlite FTS5.
sign-pack.mjs gained `--key-id` (the provisioning script's printed command uses it).
```

- `CatalogChips.tsx` **deleted**; `genreChips` / `splitGenreChips` / `PRIMARY_GENRES` / `catalogQuery` removed (no
  other callers, incl. scripts). Header `catalog-packs` icon replaced by the hub row `catalog-hub-packs`.
- New UI files: `CatalogHub`, `CatalogHubParts`, `CatalogListPage`, `CatalogFamilyPills`, `CatalogRows`,
  `CatalogSearchView`. Largest touched file: `qa-shots-06.mjs` / `qa-shots-05.mjs` 231 lines; all ≤ 250.
- i18n: Help bodies (`help.body.*`, 35 keys), Notes chrome (`note.*` 28, `common.*` 4), picker (`catalog.*` 43)
  in `{en,tr,es}-{help,notes,picker}.ts`; **711 keys** en = tr = es (611 on `main`). Also localized the shared
  `TopBar` Back, `PopoverMenu`, `ConfirmDialog`, `SaveStatus`, and Help's genre/engine labels.
- Zero private keys committed (`git status` has no `*.knkey` / `*.key`); the throwaway key used to exercise
  the provisioning script lived in the session scratchpad and was deleted.

## 2. Design decisions & trade-offs

| Decision             | (a) Chosen                                                                                                                                     | (b) Rejected & why                                                                              | (c) Reversibility                                                   |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| Effect browsing      | 6 author-facing families                                                                                                                       | 14 raw engine buckets: engine names (`text-alchemy`) mean nothing to an author; 14 tiles scroll | Data-only (`EFFECT_FAMILIES`); regrouping is one array edit + test  |
| Default genre tab    | From the book's DNA (`genre`→Spec, `grounded`→Grounded, core by feel: parchment / dossier / editorial → Grounded)                              | Remember last tab: wrong for a new book; always Speculative: buries grounded authors            | `defaultCategory()` is one pure function                            |
| Sub-page filter      | One row only: Genre → All + icon pills for present families (a11y label = full name); Family → 3-segment                                       | Text pills (overflow at 360 dp in tr/es); a second row (the pile-up we removed)                 | Swap `CatalogFamilyPills` for `SegmentControl` if icons test poorly |
| Back / place keeping | Sub-pages are 1 level deep; Back → hub; Android back clears search → hub → close; `rememberRoute` reopens the same sub-page after the cue form | Full stack history: unneeded at depth 1                                                         | Route is a plain value; a stack is additive                         |
| R2 publishing        | `--dry-run` default, verify-first, manifest-last, dev-key refusal                                                                              | Direct `--apply` default: one typo publishes; manifest-first can point clients at missing packs | Flags only                                                          |

## 3. Gate 5 — Android 16 (`kn_api36_16k`, API 36, PAGE_SIZE 16384) RC matrix

No physical phone attached (`adb devices` empty), so the emulator was used. Release build with `SENTRY_*` unset.

| Item                          | Result                                                                                                                                                                                                                                                                                                      |
| ----------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `app-release.aab`             | **50,801,925 B (48.45 MB)** · 62 `.so`                                                                                                                                                                                                                                                                      |
| `app-release.apk`             | **74,712,546 B (71.25 MB)** · 62 `.so` · zipalign `-P 16` PASS                                                                                                                                                                                                                                              |
| `verify-android-artifact.mjs` | exit 0 · AAB **62 pass / 0 fail** · APK **62 pass / 0 fail** at `0x4000` (= 04A's 62: zero native churn)                                                                                                                                                                                                    |
| Merged manifest               | `targetSdkVersion="36"`, `allowBackup="false"`, `fullBackupContent` + `dataExtractionRules`, `autoVerify="true"`, `KnWriterWidgetProvider`, `enableOnBackInvokedCallback`: **0**; permissions INTERNET, ACCESS_NETWORK_STATE, VIBRATE, USE_BIOMETRIC, USE_FINGERPRINT, own receiver perm — **0 restricted** |
| Cold start                    | clean install, `am start -W` **TotalTime 812 ms**, 0 FATAL                                                                                                                                                                                                                                                  |
| **Hermes cold seed**          | `[Packs] seeded 8 packs / 100 blueprints in 840ms` (logcat, `ReactNativeJS`)                                                                                                                                                                                                                                |
| End-of-run footprint          | **TOTAL PSS 247,542 KB** (RSS 412,828 KB)                                                                                                                                                                                                                                                                   |
| Shutdown                      | `adb -e emu kill`; 2 × 12 MB `emulator.exe` wrappers lingered (as in 04A), stopped by PID → **0** remain                                                                                                                                                                                                    |

| Check                     | Status | Evidence                                                                                                                                                                                                                                                                                                                                                                     |
| ------------------------- | ------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| G5-1 Cold seed            | PASS   | 840 ms on first Insert Cue; sheet opened with all counts, no ANR / freeze dialog                                                                                                                                                                                                                                                                                             |
| G5-2 Picker nav @ 411 dp  | PASS   | Hub: 2 quick tiles, Spec/Grounded (4/4), 2×2 genres, 2×3 families, All 100, Packs "8 verified". Mystery & Noir → Back, "12 gimmicks", 6-pill row, `foia-memo` inserted from it; Back → hub; Documents & Seals 19 → Grounded 12; "barometer" → 1 result Aneroid Barometer; clear × → hub; Pack Manager 8 packs · 100, Verified badges                                         |
| G5-3 04B / 05A on device  | PASS   | `KnReaderWebView` at `appassets…/reader/index.html?preview=1`; bespoke-3d shows settled SVG dice `[1, 1]` + "Snake eyes" immediately on Auto **and forced High** (no blank card); `foia-memo` bars wrap inline, tap → "Revealed: Deputy Dir. K. Morrow", 0/3 counter; bottom-edge tap at y = 2300/2400 on `tool-addGimmick` with keyboard closed opened the picker first try |
| G5-4 Türkçe               | PASS   | Help bodies Turkish ("Harici yedek klasörü…", "30 günlük Çöp Kutusu…"); NoteTopBar Geri / Geri al / Yinele / Daha fazla seçenek / Kaydedildi; reset to System                                                                                                                                                                                                                |
| G5-5 Footprint & shutdown | PASS   | PSS above; app PID 12337 unchanged all run; 0 app FATAL / 0 ANR. The crash buffer holds a SIGABRT tombstone from the **system `traced`** daemon, not the Writer                                                                                                                                                                                                              |

## 4. Honest self-critique

1. **Cold seed 840 ms > the 500 ms bar.** It runs once per install/upgrade behind the sheet's "Loading the
   catalog…" state, but on a low-end phone this could be 2–3 s. Cheap fix next pass: verify 8 packs in parallel
   batches or yield between packs; better: precompute the verified flag at build time and verify lazily.
2. **WebGL loss not directly observed.** The WebView console isn't bridged to logcat, so I proved the user-visible
   contract (settled lite dice immediately on Auto and High) but not the `webglcontextlost` event itself.
3. **Hub height at 360–411 dp:** the Packs row sits just below the fold (one short scroll). Acceptable, but
   moving "All · Packs" above "Browse by effect" would make Packs visible without scrolling.
4. **tr/es tightness:** gates pass (0 px overflow, all tiles inside the sheet), but genre titles wrap to 2 lines
   at 360 dp (e.g. "Siber ve Bilimkurgu") and family subtitles had to be shortened to fit one line.
5. **Still-English surfaces:** the metrics ribbon / Analysis vocabulary (`CHARS`, `WORDS`, `DENSITY`, "Hide
   metrics" — ~30 metric labels in `analysis/metrics.ts`) and blueprint names/taglines (pack data). Out of this
   brief's named scope; the metrics labels are the obvious next i18n task.
6. **Genre-page icon pills** rely on Feather glyphs + a11y labels; sighted authors may not decode "activity" =
   Meters. Worth a 5-second hallway test.
7. **Craft nits seen on device (pre-existing 05A styling):** centered loot/class lines keep a left accent bar
   that floats away from the centered text; the bounty header stacks ◆ and a dot; the `foia-memo` stamp corner
   renders an empty frame on the light theme.
8. Worker 2 reported "1161 keys"; the real count is 711 (re-measured). Worker 1 ran a repo-wide Prettier pass;
   the diff was audited and only touches directive files.
9. Search screenshot on device shows the emulator Gboard's floating toolbar over the list (emulator keyboard mode).

## 5. Metrics & verification matrix

| Command                                           | Result                                                                                                                                                                                                                                                                                 |
| ------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm check`                                      | tsc ×3 clean · ESLint 0 warnings · Vitest **144 files / 1445 tests** (new: `catalog-nav.test.ts`, `note-chrome.test.ts`, `rc-tooling.test.mjs`, `smoke-packs.test.mjs`). The qa-runner's first run hit 4 timeouts / 1 perf miss **while Gradle was compiling**; clean re-run 1445/1445 |
| `pnpm build` + bundle-report                      | reader initial JS **12.0 KB gz** (≤ 13.0) · zod none · 0 `@noble` / `ed25519` / `knpack` in `apps/reader/dist`                                                                                                                                                                         |
| `pnpm factory:critic`                             | 100 blueprints / 8 packs, 0 failing · 8/8 Ed25519 · Gate 5 **200/200** renders, 0 problems                                                                                                                                                                                             |
| `smoke.mjs`                                       | **31 ✅ / 0 ❌**                                                                                                                                                                                                                                                                       |
| `smoke-packs.mjs`                                 | **6/6**: manifest 8 packs/100 · valid install + cache 8 + FTS5 finds `Aneroid Barometer` & `foia-memo` (100–353 ms) · SHA-256 tamper → `integrity`, 0 rows · re-hashed tamper → `BAD_SIGNATURE`, 0 rows · `UNKNOWN_KEY`, 0 rows · cache headers                                        |
| `upload-r2.mjs` (dry)                             | 9 objects, 207.8 KB, manifest last; warns 8 dev-signed packs                                                                                                                                                                                                                           |
| `pnpm writer:export` / `writer-shots.mjs`         | exit 0 / **178 ✅ / 0 ❌** (includes the updated `ov04Pass`)                                                                                                                                                                                                                           |
| `smoke-publish.mjs`                               | **32 ✅ / 0 ❌**                                                                                                                                                                                                                                                                       |
| `qa-shots-05.mjs` (regression, updated selectors) | **12 ✅ / 0 ❌**                                                                                                                                                                                                                                                                       |
| `qa-shots-06.mjs`                                 | **19 ✅ / 0 ❌**: 6 family cards · en/tr/es hub 17 tiles inside sheet, 0 px overflow, all targets ≥ 48 dp · sub-page Back/filter/star ≥ 48 dp · Documents 19 = 12 + 7 · FTS · tr/es Help 0 English paragraphs · NoteTopBar "Geri al"/"Deshacer" · 0 console errors                     |

Run note: `smoke.mjs`, `writer-shots.mjs`, `smoke-publish.mjs` need `NODE_PATH="$(npm root -g)"` on this machine
(Playwright is global-only); `qa-shots-05.mjs` must use its default `--shots` dir (it reads critic sheets there).

## 6. Visual evidence (`qa-shots-overhaul06/`, git-ignored, uncropped)

1. `01-cue-picker-hub-and-subpages.png` — web 390 dp: hub · Grounded toggle · Mystery & Noir · "barometer".
   Scrutinize: family cards (icon + count row, 2-line title, 1-line subtitle); "1 result" singular.
2. `02-help-and-notes-full-i18n.png` — tr / es Help formatting + backup bodies and NoteTopBar at 360 dp.
   Scrutinize: Turkish "kel." / Spanish "pal." word pill; English metrics ribbon (known follow-up).
3. `03-gate5-android-cue-hub.png` — emulator hub · Mystery & Noir · FTS · Pack Manager.
   Scrutinize: segment thumb on Speculative (DNA default); Packs row below the fold.
4. `04-gate5-android-preview-05a.png` — `KnReaderWebView` High tier: settled lite dice · foia bars · one revealed.
   Scrutinize: bar wrapping across the line break; reveal counter.
5. `05-gate5-android-turkish-help.png` — Turkish Help + NoteTopBar + centered bounty / tarot titles.
   Scrutinize: "Loot: The Warden Chest" / "Lampwright of the Low Road" centered under eyebrows, above badges.

## 7. Play Store sign-off — next 3 actions (see `docs/RELEASE-CHECKLIST.md`)

1. Run the offline `prod-2026-01` key ceremony (§1), ship the `pack-keys.ts` public key, re-sign packs.
2. Create the R2 bucket + CORS and publish with `upload-r2.mjs --apply` (§2), then point a phone at the manifest.
3. Do the 5-minute physical-handset check (§5) — real GPU 3D dice and real cold-seed ms are still unproven.
