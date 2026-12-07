# HANDOFF — Whole-Project Polish Pass (Batches 1–4)

## Tier 1 — Decision Header
- **Branch / Head / Base:** `main` @ `abfb1cf` (plus this handoff + shot-landmark commit) · Polish base: `cb73f3d` (`OVERHAUL-08B`) · Overnight session base: `0220c14`
- **Overall Verdict:** **Ready for review** (all 4 polish batches merged to `origin/main`; zero regressions across all gates)
- **Diff Footprint:**
  - Polish Batches 1–4 (`cb73f3d..abfb1cf`): `124 files changed, +1931 / -911`
  - Full overnight run (`0220c14..abfb1cf`, incl. `OVERHAUL-08A` & `OVERHAUL-08B`): `206 files changed, +4186 / -1228`
  - **`packages/core` Schema Lock (`schema.ts`, `guard/`, `dna/types.ts`, `dna/resolve.ts`):** `0` bytes changed
- **Key Measured Numbers:**
  - `pnpm check`: `tsc` ×3 `0` errors · `eslint --max-warnings 0` `0` warnings · Vitest **`162/162` files, `1,595/1,595` tests PASS**
  - `pnpm build` + `bundle-report.mjs`: Initial reader JS **`6.8 KB gz`** (target `10.0 KB`, hard cap `13.0 KB`) · all non-3D engine chunks `<= 5.9 KB gz` · `three`/`cannon-es` lazy in `bespoke-3d` only · `0` `zod`/`@noble/*`/`.knpack.json` in `apps/reader/dist`
  - `pnpm factory:critic:static`: **`34/34` blueprints in `8` packs, `0` failing** (with new Gate 4 empty-tag check)
  - `pnpm factory:verify`: **`8/8` Ed25519 packs PASS** + audio provenance (`0` unverified CC0 assets)
  - Playwright `smoke.mjs`: **`42/42` engine × tier leak checks clean**, live Calm Mode `runtime 0`, `0` overflow at `360 px`, `0` console errors
  - Playwright `writer-shots.mjs` (phone + tablet): **100% PASS**, `0` console errors
  - Visual Atlas `debug-visual-atlas.mjs --with-writer`: **12 DNAs + 34 blueprints + 14 Writer screens (dark + light)** = `0` DOM warnings, `0` `sampleProps` mismatches; dual independent visual audits PASS (`0` high/medium regressions)
  - Android 16 single-ABI (`arm64-v8a`) release APK (`apps/writer/dist/kinetic-writer.apk`, `44 MB`, `SENTRY_*` unset): `zipalign -c -P 16 -v 4` **PASS**, **`31/31` `.so` at `0x4000` + ELF `p_offset`/`p_vaddr` congruence PASS**, **`56` offline reader JS chunks PASS**, manifest **PASS**, `0` secrets
- **Generated Artifacts:** `handoff-out/` (gitignored), `debug-audit/` (gitignored, 5 master canvases + `report.json`)

---

## Tier 2 — Deep Technical Record

### 1. Root Causes & Mechanical Changes

#### Polish Batch 1 (`683a442`) — Writer Data Safety, Flows & Dead Code
- **Autosave draft loss & retry (`apps/writer/src/store/autosave.ts`, `SaveStatus.tsx`, `store/use-exit-flush.ts`, `use-chapter-draft.ts`):**
  - Replaced single-shot drain with `while (pending)` loop and preserved failed draft payloads so `flush()` retries instead of discarding edits; added tap-to-retry in `SaveStatus.tsx`, shared `useExitFlush` on both Chapter and Note editors, and reset stale draft state when `chapterId` changes. Added 2 regression tests in `autosave.test.ts`.
- **Rule split cue preservation (`apps/writer/src/editor/flow.ts`, `prose-runs.ts`, `flow.test.ts`):**
  - `splitRunAtRule` now preserves hidden cues via `restoreHidden` and splits multi-paragraph tails via `runToBlocks`.
- **Story Bible & Navigation (`notes/Breadcrumbs.tsx`, `notes-docs.ts`, `NoteHeader.tsx`, `NotesWorkspace.tsx`, `PublishSheet.tsx`, `app/preview.tsx`, `RecordStage.tsx`, `FindReplaceBar.tsx`, `PopoverMenu.tsx`, `folders/[folderId].tsx`, `novel/[novelId]/index.tsx`, `LayoutPrefsSheet.tsx`, `UpgradeSheet.tsx`):**
  - Fixed off-by-one breadcrumb navigation (`crumbs[i - 1]`), added interactive Kind & Book `PopoverMenu` pickers in `NoteHeader`, pre-seeded active filter kind + empty-state quick-create chips (`Note`, `Character`, `Location`, `Lore`), hid dead Search/Sort icons when Notes is empty, replaced `Alert.alert` import failure with inline error banner, fixed stack-wiping `routes.appSettings` → `routes.settingsPublishing`, added 16:9 corner escape hatch + Android `BackHandler` to `RecordStage`, auto-jumped to match 0 on `FindReplaceBar` query changes, constrained `PopoverMenu` to scrollable `maxHeight: 70%`, wrapped folder and novel screens in `ItemLockGate`, synced `LayoutPrefsSheet` to live toolbar buttons, and added `<Feedback>` in `UpgradeSheet` unlocked state.
- **Dead-code & Docs hygiene:** Removed 5 dead files (`GimmickPill.tsx`, `PreviewStatusNote.tsx`, `OsReducedPill.tsx`, `tier-segments.ts`, `scripts/lib/qa-stitch.mjs`), rewrote `README.md` for v1.0, and archived `PROJECT_PLAN.md` → `docs/archive/PROJECT_PLAN-v0.md`.

#### Polish Batch 2 (`3a60f5d`) — Writer Visual Design
- **Book Style Studio (`dna-presets.tsx`, `dna-preview.tsx`):** Theme-aware Light/Dark `resolveVisualDna` preview cards, 3rd visible `--dna-ink` swatch, 3-line subtitle, crisp 1px `hairline` preview border, hid raw WCAG/APCA telemetry unless contrast `< 4.5`.
- **Light/Dark Contrast & Controls (`DialogueBlockEditor.tsx`, `Toggle.tsx`, `palette.ts`, `SegmentControl.tsx`, `TestVibrationRow.tsx`, `FormattingSection.tsx`, `CuePill.tsx`):** WCAG AA (`>= 4.5:1`) light-mode speaker colors, crisp white dark-mode ON toggle thumb, lifted dark `surfaceElevated` (`#262F2F`) + `borderStrong` active segment thumb, trailing `Test vibration` pill replacing misleading `>` chevron, real formatting previews + non-macOS icon on Android, and inset accent stripe + trailing chevron on `CuePill`.
- **Library & Cue Picker (`novel-summary.ts`, `BookCoverThumb.tsx`, `NovelCard.tsx`, `CatalogHub.tsx`, `StartHereShelf.tsx`):** Theme-aware DNA typographic covers, top-right pinned `⋯` so word count never truncates, removed double-stacked `SegmentControl` and redundant `All story effects` row, added `+` insert hint on starter cards.

#### Polish Batch 3 (`ac67cd9` / `4042bf9`) — Reader Runtime, DNAs, Tiles, Ornaments, 14 Engines & Exports
- **Reader Runtime (`apps/reader/src/dna-apply.ts`, `app.ts`, `views/reading.ts`, `reading/pacing.ts`, `runtime/scene-atmosphere.ts`, `views/settings.ts`, `styles.css`):**
  - Exported & wired `detachDna(root)` on chapter unmount (eliminates leaked `MutationObserver`), stopped eagerly baking all 14 `SURFACE_MATERIALS` PNGs on chapter open (bakes active material only; `kit.ts` lazy-bakes overrides & refreshes via `ctx.onDnaChange`), cut `warm-glow` mix `0.3 → 0.12`, forwarded `--dna-page-accent` into Soft Page Harmony `PAGE_TOKENS`.
  - Stored/cleared `Pacer` 400 ms scroll timer in `dispose()` and filtered `button, a, [role="button"]` clicks out of `enqueue()` beat-skip so tap-triggered 3D cues aren't skipped prematurely.
  - Mounted `.kn-scene-lighting` inside `opts.root` (resolves `--dna-*` vars), created `lightingEl` lazily in `syncVisuals()` (fixes Calm Mode off recovery), added `{ signal }` `resize` & `DNA_EVENT` particle listeners, added scroll-geometry bidirectional scroll-up atmosphere restoration, and added distinct `mist` & `dapple` particle presets in `particle-field/sim.ts` + `atmosphere-presets.ts`.
  - Added `max-height: 90dvh; overflow-y: auto` to `.kn-sheet-panel`, disabled `Spectacle`/`Sound` chips when Calm Mode is active, preserved focus across settings re-renders, and synced `dataset.tierPref`/`dataset.tier` on live switches.
- **Procedural Surface Tiles & Ornaments (`packages/engines/src/shared/surface-tiles.ts`, `surface-tiles-draw.ts`, `ornaments.ts`, `ornaments-grounded.ts`, `kit.ts`):**
  - Refined `newsprint` (4 px micro-stipple dividing 128), softened `parchment` & `mottled-stone` grain/alpha (`<= 0.025`), replaced `linen` solid grid with staggered woven dashes, used cool charcoal light ink (`24,28,34`) on `brushed-metal`/`crt-glass`, removed `minimal` dashed top rule, equalized `cyber-brackets`, removed `kn-e-orn-tab` from `dossier-stamp`, moved `stationery-postmark` to bottom-right, shortened `broken-hairline` ticks to 4 px, and suppressed neon glow spread on organic/print ornament grammars.
- **14 Story Effect Engines (`packages/engines/src/`):**
  - `bespoke-3d`: Single centered `lighterSvg()` silhouette (fixes duplicate flames), enlarged dice SVGs (`40 px`), added `playZippoLite`, `lease.lost`/`lease.ready()` + chimney `dark` fade + flame light flicker in `zippo/high.ts`, frame-locked clatter audio (`createClatterPlayer`) + peak slam haptic in `dice/high.ts`, unspoiled Frame-0 `drawResting()` + cardinal-red compass North tip (`#b93a2b`) + live `onDnaChange` repaint in `canvas25d.ts`, cached `(w, h, dpr)` + `pagehide` idle dispose in `webgl-stage.ts`.
  - `tactile-reveal`: Mounted `buildSeal` whenever `props.seal` is declared (revives `linen-envelope-flap`), Retina DPR `wipe.ts` + silvered-mirror `fog-wipe` visibility in Light Mode, `ctx.raf` `--p` biometric progress ring, clean open-state reveal & wax crimson tinting (`5.9 KB gz` chunk, under `6.0 KB` cap).
  - `text-alchemy`: Fixed `.kn-e.kn-e-text-alchemy--cipher` padding specificity, CSS Grid overlap for `whisper`, deeper `#060606` FOIA redaction bars, hid `Re-redact` when `n === 0`, `glideHeight` + `onLand()` in `gaslight`, abort-safe `cipher` settle.
  - `artifact-doc`: Mounted dossier ornament inside `.kn-e-artifact-doc__sheet` (zero floating ghost corners across 12/12 DNAs), suppressed ornament when stamped, full-width `exhibition-program` header border + dark-safe shadow fold crease, `broadsheet-clipping` serif headline, `train-ticket` nowrap + bordered notches, `letter-spacing: normal` on `__paras`, clamped dossier radius `<= 4px`, pager disabled opacity `0.50` + `ArrowLeft`/`ArrowRight` + `paper-rustle`.
  - `frame-hud`: Reset `badgeEl` to `defaultBadge` on tab switch, fixed `shown.length` duration, widened header horizontal padding (`22px`) to clear corner ornaments, tabular `Key: Value` stat alignment, cleaner `decree` line spacing.
  - `chat-thread`: Incoming-only (`side === 'left'`) typing dots, merged typing-dot removal + message reveal into one `glideHeight`, tap-to-advance, pause/resume, non-duplicate sender/time display in `sms`/`telepathy`, centered `telepathy` header.
  - `telemetry-meter`: Added `min` + `warnWhen: 'above' | 'below'` support in `index.ts` & `dial.ts`, preserved decimal precision, snapped `bars.ts` threshold tick to `1/16` cell boundaries, stopped high-tier RAF cleanly on `high → lite`.
  - `kinetic-prose`, `margin-note`, `spatial-layout`, `particle-field`, `stage-glide.ts`: Traveling `.c.is-head::after` caret + punctuation pauses + tier-change cleanup; per-chapter auto-numbered footnotes + `glideHeight(..., onFinish)` close fade + superscript pill; `[data-state=playing]` animation gating + suppressed repeated mobile speaker tags; `lite → high` particle re-seed.
- **Forms, Exports & Critic (`form-tiers.ts`, `form-records.tsx`, `export/html.ts`, `html-css.ts`, `flatten.ts`, `gimmick-text.ts`, `spatial-layout/blueprints.ts`, `critic-gates.mjs`):**
  - Moved `seal`, `settledText`, `statusLabel`, `steadyLabel`, `min`, `warnWhen` into Style & Behavior; auto-enabled multiline editing on `lines`/`body`/`text`/`reveal` record columns; rendered `epubXhtml` inside `.cue-block` in HTML/PDF export; marked cue transcripts `quote: true` in `flatten.ts`; cleaned `[[...]]` markers in `text-alchemy` exports; added `[col]` labels in `spatial-layout` exports; added Gate 4 empty-tag rejection in `critic-gates.mjs`.

#### Polish Batch 4 (`d9757ec` / `abfb1cf`) — Publish API, Android Plugins & Build Tooling
- **`apps/publish-api/`:** Rate-limited `/api/verify` & `/api/moderation/*` before `authorize()`, converted `readCappedText()` to streaming chunked byte counter (prevents chunked-body OOM DoS), added PNG/JPEG/WebP magic-byte verification in `decodeCover()`, added `'X-Content-Type-Options': 'nosniff'` on `/novels/*`, switched reporter IP hashing to keyed HMAC-SHA256 (`ipHashSecret` / `IP_HASH_SECRET`), implemented conditional ETag CAS (`putIfMatch` + retry loop) for `novels/index.json`, logged unexpected `500` errors, added `DELETE /api/moderation/reports/:id` + cursor pagination (`?limit=&cursor=`), persisted `estimatedMinutes` on `novel.json` at publish time, stripped bodies on UGC `HEAD` responses, and added `security-and-store.test.ts` (5 comprehensive tests).
- **Android Plugins & Build Tooling:** Synced `RELEASE_REMOVED` in `with-android-release.js` with `app.json` (`ACTIVITY_RECOGNITION`, `READ_MEDIA_IMAGES`), filtered `supportedModes` to native physical resolution in `with-android-polish.js`, implemented `SaveFileModule.invalidate()` promise/listener cleanup, added `['file', '.']` exclusion to `android-backup-rules.js`, added cross-platform Node build dispatcher `scripts/run-android-build.mjs` (`pnpm android:apk` / `pnpm android:aab`), upgraded `scripts/lib/elf-align.mjs` with `p_offset % 0x4000 === p_vaddr % 0x4000` congruence check (+ test) and `verify-android-artifact.mjs` with `$HOME/Android/Sdk` lookup + manifest & zero-secret checks, added generated audit/handoff ignores to `eslint.config.js`, and made `STAMP_LINE` CRLF-safe in `sign-pack.mjs`.

### 2. Contracts & Surface Deltas
- **Core Schema (`packages/core/`):** Unchanged (`0` bytes in locked schema/guard/DNA files).
- **Publish API (`apps/publish-api/`):**
  - New optional `Env.IP_HASH_SECRET` / `HandlerConfig.ipHashSecret`.
  - New route `DELETE /api/moderation/reports/:id` (200/404).
  - `GET /api/moderation/reports` now supports `?limit=&cursor=` and returns optional `nextCursor`.
  - Published `novel.json` now persists `estimatedMinutes`.
  - `ObjectStore` gains optional `putIfMatch(key, body, contentType, etag)`.
- **Package Scripts:** `pnpm android:apk` and `pnpm android:aab` now route cross-platform via `scripts/run-android-build.mjs`.
- **i18n (`en`/`tr`/`es`):** 100% strict key parity preserved across all 3 locales.

### 3. Deviations & Trade-offs
- **Signed `.knpack.json` packs untouched:** The Ed25519 dev private key is intentionally excluded from the repository, so signed pack JSONs (`scripts/gimmick-factory/dist/*.knpack.json`) were NOT re-signed. Instead, `wax-seal-letter` crimson wax tinting was achieved in CSS (`tactile-reveal/styles.ts`) and multiline record columns were auto-enabled in `form-records.tsx` — preserving 8/8 Ed25519 pack signature verification while delivering the exact UX improvements.
- **CC0 Audio Assets:** `docs/AUDIO-PROVENANCE.json` remains at `"assets": []` (procedural WebAudio fallback) per the `OVERHAUL-08B` stop-gate until verified CC0 `.ogg` recordings are supplied.
- **No Universal Multi-ABI APK / No `OVERHAUL-09` Release Ceremony:** Deferred per explicit user instruction; verified with single-ABI `arm64-v8a` release APK only.

### 4. Verification Boundary
- **Proven (executed & passed on `abfb1cf`):**
  - `pnpm check` → `tsc` ×3 (`0` errors), `eslint --max-warnings 0` (`0` warnings), `vitest run` (`162/162` files, `1,595/1,595` tests PASS).
  - `pnpm build` + `node scripts/bundle-report.mjs` → Initial JS `6.8 KB gz`, all non-3D engines `<= 5.9 KB gz`, `three`/`cannon-es` strictly in `bespoke-3d`, `0` forbidden deps.
  - `pnpm factory:critic:static` → `34/34` blueprints in `8` packs, `0` failing.
  - `pnpm factory:verify` → `8/8` packs Ed25519 + SHA-256 verified, audio provenance verified.
  - `NODE_PATH="$HOME/.local/lib/node_modules" node scripts/smoke.mjs` → `42/42` engine × tier leak checks clean, live Calm Mode `runtime 0`, `0` overflow at `360 px`, `0` console errors.
  - `pnpm writer:export && NODE_PATH="$HOME/.local/lib/node_modules" node scripts/writer-shots.mjs` → Phone + tablet packs 100% PASS, `0` console errors.
  - `NODE_PATH="$HOME/.local/lib/node_modules" node scripts/debug-visual-atlas.mjs --with-writer` → `0` DOM warnings, `0` `sampleProps` mismatches; dual text-only visual audits PASS.
  - `bash scripts/build-android-apk.sh --abi arm64-v8a` + `node scripts/verify-android-artifact.mjs apps/writer/dist/kinetic-writer.apk` → `44 MB`, `zipalign -P 16` PASS, `31/31` `.so` aligned & congruent (`0x4000`), `56` offline reader chunks PASS, manifest PASS, `0` secrets.
- **Inferred / Static only:**
  - `with-android-polish.js` native resolution-filtered `preferredDisplayModeId` & `SaveFileModule.invalidate()` (compiled cleanly inside release Kotlin/R8 APK build, not exercised on a 120 Hz physical panel).
  - Cloudflare R2 `onlyIf` conditional `putIfMatch` verified via unit mock (`security-and-store.test.ts`), not against live Cloudflare R2 edge.
- **Untested / Needs physical handset:**
  - On-device Android 15/16 smoke (IME focus, Play Billing 9.1.0 License Tester sandbox flow, 120 Hz panel refresh lock, `SaveFile` picker cancel/backgrounding, WebGL dice/lighter hardware rendering).

### 5. Visual & UX Self-Critique (Low-Severity Nits Remaining)
- `Stationery` DNA (`sunlit-epistolary`) bottom-right postmark stamp sits close beneath the final stat value on compact `frame-hud` cards (legible, slight tightness).
- `linen-envelope-flap` dark-mode scratch-off diagonal stripe overlay is slightly busier than its light-mode woven finish.
- `police-dossier` in `Noir Slate` / `Chronicle` wraps `Status: Unresolved` onto 2 lines due to wide monospace metrics (no clipping).
- `broadsheet-clipping` drop-cap + narrow justified first line creates loose word spacing on 360 px viewports.

### 6. Leftover Debt & Next Follow-ups
1. **Manual Audio Drop:** Add verified CC0 `.ogg` ambient loops to `apps/reader/public/audio/` + `docs/AUDIO-PROVENANCE.json` when ready.
2. **Signed Pack Refresh (when key holder signs next release):** Add `min: 28, warnWhen: 'below'` to `aneroid-barometer` and remove duplicate `body`/`pages` overlap on `police-dossier` in `scripts/gimmick-factory/sources/`, then re-sign with `pnpm factory:sign`.
3. **On-device Testing & `OVERHAUL-09` (when user is ready):** Physical handset QA, Play Console `studio_unlock` setup, universal AAB (`pnpm android:aab`), and Closed Testing rollout.
