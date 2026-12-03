# HANDOFF — OVERHAUL-05: Gimmick Factory, Ed25519 Signed Packs, 5-Gate Critic, First 100 Blueprints

Branch `feat/overhaul-05-gimmick-factory-r2-packs` off `main` @ `bc5f3f0` (OVERHAUL-04B merged).

**Who did what:**

- **Main (Opus 5.5, Medium):** Phase A (polish, pack contract, critic), Phase C (Writer Pack Manager) and QA.
- **Two `builder-sonnet` workers:** wrote the 70 new blueprints into disjoint `sources/` folders.
  - Worker 1: 4 speculative packs, 36 new.
  - Worker 2: 4 grounded packs, 34 new.
- **One `qa-runner` (Haiku):** ran the final sweep.

## 1. Architecture & public contracts

**`@kn/core/gimmicks/packs`** is a new subpath. Writer and factory only; it is never in reader chunks.

```ts
interface GenrePackPayload { packId; version /*semver*/; genre; title; category: 'speculative'|'grounded';
  keyId; publishedAt; blueprints: GimmickBlueprint[] }
interface SignedGenrePack extends GenrePackPayload { signature /*128 hex, Ed25519 over canonicalJson(payload)*/ }
verifySignedPack(raw: unknown, ring = DEFAULT_PACK_PUBLIC_KEYS): {ok:true,pack} | {ok:false, code:
  'MALFORMED'|'UNKNOWN_KEY'|'BAD_SIGNATURE'|'INVALID_BLUEPRINT'|'GENRE_MISMATCH', detail}
// @kn/core/gimmicks/pack-sign (factory + tests): signPackPayload(payload, seedHex), publicKeyHex, randomSecretKeyHex
```

**Writer `CatalogRepository`.**

```ts
installSignedPack(raw, { keyRing?, source?: 'bundled'|'downloaded' }): Promise<InstalledPack> // throws PackVerificationError, 0 writes
listInstalledPacks(): Promise<InstalledPack[]>   // id, title, version, category, keyId, count, source, verified
removePack(id, { force? })                       // bundled packs protected unless force
```

**Pack Manager (`apps/writer/src/packs/`).**

- `bundled.ts`: the 8 signed `.knpack.json` files, imported from `scripts/gimmick-factory/dist/`.
- `catalog-seed.ts`: verifies and installs them on a stamp change (`2:<id@ver#sig12>…`). It removes only legacy `starter-*` packs and keeps a downloaded pack whose version is newer.
- `r2-client.ts`: `fetchManifest`, `availableUpdates`, `installRemotePack`.
  - https only; manifest ≤ 256 KB, each pack ≤ 512 KB.
  - Checks the manifest sha256, then Ed25519, then caches.
- `pack-cache(.web).ts`: `Paths.document/gimmick-packs/<id>.json`, or localStorage on web.
- UI:
  - `PackManagerSheet` opens from the `package` header icon in the Cue Picker.
  - `PackManifestCard` sits in Settings › Publishing. Its URL is empty by default, so the app makes zero unsolicited requests.

**DB port:** adds `listGimmickPacks()` and `deleteGimmickPack(id)`, in both the memory and SQLite drivers.

**Critic CLI (`scripts/gimmick-factory/`).**

| Command                                                                          | What it runs                                                             |
| -------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| `pnpm factory:critic:static`                                                     | Gates 1–4                                                                |
| `pnpm factory:critic`                                                            | Gates 1–5 plus signature and staleness verification                      |
| `pnpm factory:sign -- --dev-key`                                                 | Signs with the dev key, or with `KN_PACK_SIGNING_KEY_HEX`                |
| `pnpm factory:verify`                                                            | Verifies the signed dist packs                                           |
| `node scripts/gimmick-factory/generate-pack.mjs --pack … --engine … [--dry-run]` | Claude Opus 5.5 drafts for human review, Gates 1–4 pre-run, never signed |

**Key custody:**

- Zero private keys committed: a grep of the repo for the dev seed returns nothing.
- `.gitignore` blocks `*.knkey` and `kn-pack-*.key`.
- `pack-keys.ts` holds the public key `dev-2026-01` only.
- `docs/PACK-SIGNING.md` covers custody, `prod-2026-01` provisioning, rotation and compromise.

**File size:** every touched `.ts`, `.tsx` or `.mjs` file is ≤ 250 lines. The largest are `memory-driver.ts` (250) and `catalog-repo.ts` (246).

**Frozen core:** `packages/core` changed as the brief allows (DNA polish plus the pack contract): 10 files, +367 lines.

## 2. Design decisions & trade-offs

| Topic                | (a) Chosen                                                                                                         | (b) Rejected & why                                                                                                                                  | (c) Reversibility             |
| -------------------- | ------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------- |
| Hermes SHA-512       | `ed.hashes.sha512 = sha512` from `@noble/hashes` (noble v3 API, not v2's `etc.sha512Sync`)                         | Async WebCrypto verify (Hermes has no SubtleCrypto); a native module (needs `.so` and prebuild)                                                     | High                          |
| Key custody          | Dev seed in `<tmpdir>`; prod seed offline, injected by env var for one run; public ring in git                     | Committing a dev private key "for convenience": anyone could then sign packs that every Writer trusts                                               | High: add/remove ring entries |
| Cold start           | 8 signed packs bundled and verified at seed time; R2 opt-in                                                        | R2-only cold start (a network dependency on first launch breaks the offline-first rule)                                                             | High: drop `bundled.ts`       |
| Anti-slop            | Jaccard 0.55 over name + tagline + layout + sampleProps, per engine, plus a 16-pattern cliché list                 | Embedding similarity (a model dependency in CI); 0.4, which flagged same-engine siblings that share field-key vocabulary (`docType`, `referenceNo`) | High: one constant            |
| Reader isolation     | `?sheet=pack` ships zero blueprints; Playwright injects the pack via `__knLoadPackSheet`                           | Importing the packs into a sandbox chunk (they would ship in `dist`)                                                                                | High                          |
| Genre slugs          | 8 pack genres. Starters are re-stamped at build (e.g. `police-dossier` noir → mystery); engine source is untouched | Editing 28 starter files (merge churn on engine-owned data)                                                                                         | Medium                        |
| Signed pack location | `scripts/gimmick-factory/dist/`, committed through a `.gitignore` negation                                         | A new workspace package, or `apps/writer/assets` (the reader sandbox and the factory read them too)                                                 | Medium                        |
| Stamp storage        | JSON-encoded setting string                                                                                        | Raw string: Document Doctor flagged it "Unreadable data" (caught in tests)                                                                          | High                          |

## 3. 100-blueprint distribution & 5-gate report

| Pack                       | Category    | Count | KB   | G1  | G2  | G3  | G4  | G5 (D + L) |
| -------------------------- | ----------- | ----- | ---- | --- | --- | --- | --- | ---------- |
| pack-litrpg-system         | speculative | 14    | 28.5 | ✅  | ✅  | ✅  | ✅  | ✅ 28      |
| pack-cyber-scifi           | speculative | 14    | 27.9 | ✅  | ✅  | ✅  | ✅  | ✅ 28      |
| pack-fantasy-myth          | speculative | 14    | 28.4 | ✅  | ✅  | ✅  | ✅  | ✅ 28      |
| pack-horror-thriller       | speculative | 12    | 24.2 | ✅  | ✅  | ✅  | ✅  | ✅ 24      |
| pack-mystery-noir          | grounded    | 12    | 26.6 | ✅  | ✅  | ✅  | ✅  | ✅ 24      |
| pack-historical-epistolary | grounded    | 12    | 25.0 | ✅  | ✅  | ✅  | ✅  | ✅ 24      |
| pack-literary-academic     | grounded    | 11    | 21.9 | ✅  | ✅  | ✅  | ✅  | ✅ 22      |
| pack-romance-cozy          | grounded    | 11    | 22.4 | ✅  | ✅  | ✅  | ✅  | ✅ 22      |

**Engines:** every engine lands exactly on its brief minimum, and the minimums sum to 100.

| Engine          | Count | Engine         | Count |
| --------------- | ----- | -------------- | ----- |
| frame-hud       | 9     | margin-note    | 7     |
| artifact-doc    | 11    | spatial-layout | 7     |
| chat-thread     | 8     | screen-fx      | 5     |
| text-alchemy    | 8     | particle-field | 6     |
| tactile-reveal  | 8     | audio-bed      | 7     |
| telemetry-meter | 8     | audio-stinger  | 6     |
| kinetic-prose   | 6     | bespoke-3d     | 4     |

Quotas live in `taxonomy.json` and are enforced by the critic. The 30 legacy blueprints break down as 28 starters plus `heirloom-coin-toss` and `brass-desk-compass`.

**What the critic actually caught:**

- **Gate 5, first run: 24 failures.**
  - Every `artifact-doc` ticket overflowed its 360 px cell by 8 px: 5 blueprints × 2 themes. This is a real engine bug, never exercised because no starter used `ticket`. The punch notches sat at −26 px. They are now half-circles flush inside the padding.
  - 14 failures were margin-note anchors at 29 px against the 36 px floor. This one is by design (inline footnote markers), so the gate now applies a 20 px floor to margin-note only.
- **Contact-sheet review:**
  - The `ADMITTED` and `MEMBERS` stamps overlapped ticket headings.
  - My first fix padded every artifact heading, and it **regressed** dossier headings ("Disappearan-ce") on the 04B grounded sheet. It is now scoped to tickets.
- **Gates 1–4:** both workers report **zero** failures on new blueprints. That is honest but weak evidence. The gates did fire during development: 100 % of quota errors before the packs were filled. Their real defects were tsc and 250-line splits.
- **Writer tests caught two of my own regressions:**
  - The seed deleted a user's unsigned custom pack.
  - The seed stamp was not JSON, which the Document Doctor flagged.

## 4. Honest self-critique

- **Repetition:**
  - The 4 audio-bed and 6 audio-stinger cards look alike on the sheets: thin strips that differ only by caption and icon.
  - Grounded tactile seals (`wax-seal-letter`, `sovereign-wax-seal`, `pressed-flower-seal`, `sealed-manuscript-envelope`) share one envelope visual. Their copy differs, but the silhouette does not.
- **Engine limits surfaced by authoring:**
  - `aneroid-barometer` uses `bars`, because the compass/radar value semantics were unconfirmed.
  - Its `UNSTABLE` badge is the engine's generic threshold word, not barometric language.
  - `rune-cipher-inscription` uses Unicode runes that the reader font may not render.
- **Export quirks:** Royal Road templates carry literal hex colours, which is allowed only in exports. EPUB XHTML is checked for balance and void tags, but not against a real XML parser.
- **Cold seed:** about 40 ms warm (122 ms first run) in Node for 8 Ed25519 verifies, Zod and 100 inserts. On Hermes, expect several times that: unmeasured on device, likely 0.3–1 s once per install or upgrade. It runs behind the Cue Picker's "Loading the catalog…".
- **Duplication:** the sources use two shared kits (`speculative-kit*`, `grounded-kit*`) with overlapping field specs. Merge them before scaling.
- **Cue Picker overflow:** at 360 dp, All, Favorites and 6 genres still scroll horizontally before the More pill. The scroll is short and the pill is 48 dp.
- **Untouched:** Cozy Botanical's subtitle still truncates ("…gentle …"). The brief named only Dark Academia.
- **Before 100 → 1,000 blueprints:**
  - Visual diversity checks: today Jaccard is text-only, so a pixel or perceptual-hash gate on sheets is needed.
  - Per-engine layout vocabulary should grow (more ticket, envelope and audio silhouettes).
  - The critic should run in CI on drafts.

## 5. Metrics & verification matrix

Filled from the final `qa-runner` sweep (§5a below).

| Metric                             | Value                                                                                                                          |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| Reader initial JS                  | 12.0 KB gz (≤ 13.0 target, 20.0 cap)                                                                                           |
| Zod, noble, packs in reader `dist` | Absent: bundle-report "Zod in reader chunks: none"; grep for `noble`, `ed25519`, pack ids and `dev-2026-01` has 0 hits         |
| `sheet-pack` lazy chunk            | 1.2 KB                                                                                                                         |
| Native and manifest churn          | 0 `.so` files, 0 Android manifest or permission changes, 0 new Writer dependencies (`@noble/*` are pure-JS deps of `@kn/core`) |
| FTS on the live 100                | 0.06–0.26 ms per query (memory engine); "barometer" → `aneroid-barometer`, "foia" → `foia-memo`                                |
| FTS on 1,000 blueprints            | Stress test still green (< 10 ms)                                                                                              |
| Cold seed                          | 32–43 ms warm, 122 ms first run (Node)                                                                                         |
| i18n keys                          | en = tr = es = 611 (+41 new); parity test green; largest locale file 149 lines                                                 |
| Unit tests                         | `packs.test.ts` (core 11, writer 9), `dna.test.ts`, `dna-categories.test.ts`, `catalog.test.ts`                                |
| Critic                             | 100 / 100 through Gates 1–4; 8 / 8 Ed25519 verified; 200 / 200 Gate 5 renders with 0 overflow and 0 errors                     |

## 5a. Final `qa-runner` sweep

`pnpm check` ✅ (tsc ×3, ESLint 0 warnings, **139 files / 1,417 tests**; QA's first run raced my deleted temp metrics test, re-run green) · `pnpm build` ✅ 12.0 KB · `factory:critic --signed` ✅ · `smoke.mjs` ✅ 4/0 · `smoke-publish.mjs` ✅ 32/0 · `writer-shots.mjs` ✅ 178/0, 0 console errors · `qa-shots-05.mjs` ✅ 10/0.

## 6. Visual evidence (`qa-shots-overhaul05/`, git-ignored)

1. `01-contact-sheet-speculative-packs.png`: LitRPG dark | Fantasy light. Check the cobalt `Boss HP` segmented meter, and the jade-slip folder tab with its `FORBIDDEN` stamp.
2. `02-contact-sheet-grounded-packs.png`: Mystery dark | Literary light | Historical dark. Check the ticket punch notches flush at the edge on `ship-manifest-1912`, and the `foia-memo` hatch redactions.
3. `03-writer-100-catalog-and-more-genres.png`: "100 gimmicks", More → Literary 11 / Romance 11, and FTS "barometer". Check the 48 dp More/Less pill, and that the overflow chips wrap instead of scrolling.
4. `04-writer-packs-manager-verified.png`: "8 packs · 100 gimmicks" with Verified and Built in badges | `foia-memo` live in Preview. Check the redaction bars and the "0 / 3 revealed" control.
5. `05-04b-polish-verified.png`, left to right:
   - Untruncated Dark Academia subtitle.
   - The 3-tab ornament picker (Grounded, with a `Core ·` marker for the active grammar).
   - The cooled Literary Folio / Domestic Tension light headers.
   - The lifted felt dice plaque with its 32 % accent hairline.
6. `sheets/*.png`: all 16 per-pack Gate 5 sheets (8 packs × dark/light).

## 7. Next-phase readiness

1. **Provision `prod-2026-01` and the R2 bucket.** Run the offline seed ceremony, ship the ring first, then upload `dist/*` and test Check for packs against the bucket's https manifest.
2. **Run batches #101–#500** through `generate-pack.mjs`, with human review and Gates 1–5. Add a perceptual-hash diversity gate and merge the two source kits first.
3. **Physical-device release Gate 5.** Measure cold seed and verify time on Hermes (mid-range Android) and the Pack Manager on a 360 dp device, then cut the release.
