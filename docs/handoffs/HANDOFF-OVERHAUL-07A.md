# HANDOFF — OVERHAUL-07A: Handset Reliability, Cold Start & Legacy `forms/` Pruning

Branch `feat/overhaul-07a-handset-reliability-speed`, cut from `main` @ `8a523c6` (06A merged).
Emulator: `kn_api36_16k` (Android 16, `PAGE_SIZE 16384`). Screenshots: `qa-shots-overhaul07a/` (git-ignored, attached).
`git diff main -- packages/core` empty · every touched source file ≤ 250 lines · 0 `any` · ESLint 0 warnings.

## 1. Root causes & fixes

### 1a. Built-in Reader `HTTP 404` (physical handset)

- **Root cause (proven):** the APK in `android/app/build/outputs/apk/release/` (built 2026-11-29 22:34) contained
  **0** `assets/reader/*` entries. `expo prebuild --clean` wipes `android/` (including `assets/reader/`), and
  `pnpm android:apk` (`scripts/build-android-apk.ps1`, the phone-install path) ran `build:preview-bundle` + prebuild but
  **never** `build:preview-assets`. `KnReaderWebView` then asked `WebViewAssetLoader` for `reader/index.html`,
  `AssetsPathHandler` hit an `IOException` and answered with a null-data `WebResourceResponse`, which the WebView
  turns into a main-frame `HTTP 404`. The URL/query handling was not the cause: `Uri.getPath()` already dropped `?preview=1`.
- **Fixes:**
  - `build-android-apk.ps1` now runs `pnpm build:preview-assets` right after prebuild.
  - Gradle guard (`plugins/android-reader-assets-guard.js`, chained from `android-webview-assets.js`):
    `verifyKnReaderAssets` runs before every `pre*ReleaseBuild`. It fails when `index.html` is missing or
    < 200 B, references no JS chunk, references a chunk that is absent, or differs from `apps/reader/dist/index.html` (stale copy).
  - Kotlin hardening (`plugins/android-webview-kotlin.js`, split out to keep files ≤ 250 lines): every appassets
    request is normalized first (query/fragment stripped, `/reader` and `/reader/` → `/reader/index.html`, `//` collapsed,
    stray root paths such as `/assets/x.js` re-prefixed under `/reader/`). A miss logs
    `E KnReaderWebView: 404 asset miss: raw=… asset=assets/reader/…`, and the JS error now reads `HTTP 404 assets/reader/<path>`.
  - `verify-android-artifact.mjs` + `scripts/lib/reader-assets.mjs`: exits 1 unless `[base/]assets/reader/index.html`
    (≥ 200 B) and ≥ 1 non-empty `assets/reader/assets/**.js` exist in **each** APK/AAB.
- **Proof:** the old handset APK now fails `Offline reader assets: FAIL (assets/reader/index.html missing…)`.
  Negative Gradle run (renamed `index.html`): `:app:verifyKnReaderAssets` FAILED, "Missing built-in reader assets at …" (then restored).
  Positive run: `verifyKnReaderAssets: OK (8 referenced chunks present)`.
- **Judgment call:** the guard hooks release pre-builds only, so Metro debug loops never need a reader build.
  It hooks `pre*ReleaseBuild`, not every `preBuild`.

### 1b. Android 15 Test Vibration

- **Cause:** `expo-haptics` → `View.performHapticFeedback()`, which Android 13–15 drops while system _Touch feedback_ is off.
- **Fix:** `ui/vibration.ts` (pure, RN-free, unit-tested) + `ui/haptics.ts#triggerTestVibration`. On Android it calls
  `Vibration.vibrate([0, 45, 70, 65])` (VibratorManager via `VIBRATE`); iOS keeps the expo-haptics sequence; web returns `'unsupported'`.
  `successFeedback()` also uses `Vibration.vibrate(30)` on Android. Tap/toggle ticks still use
  `performHapticFeedback` on purpose, so they keep respecting the user's Touch-feedback switch.
- `settings/TestVibrationRow.tsx`: an inline confirmation under the row ("Vibration sent. If nothing pulsed, check Do Not
  Disturb or your vibration settings.") plus a screen-reader announcement. 2 new keys (`settings.testVibrationSent` / `…Unsupported`) in en/tr/es.
  **Flag:** the note shows for 3.5 s instead of the brief's 2 s, because the sentence is too long to read in 2 s (`TEST_NOTE_MS`).
- **Proof:** `dumpsys vibrator_manager`: `dev.kinetic.writer … effect finished | duration 187ms | played: [Step=0ms, Step=45ms(amp 1.0), Step=70ms, Step=65ms(amp 1.0)]`. 0 crash-buffer lines.

### 1c. `react-native-enriched-markdown` first-mount last-line clip

- **Root cause (library, Android):** on first mount Fabric applies props (`fontFamily`, `lineHeight`) **before** the first
  `updateState`. `afterUpdateTransaction` → `updateTypeface()` → `layoutManager.invalidateLayout()` therefore returns early
  (`stateWrapper == null`), and Yoga keeps `InputMeasurementStore.initialMeasure`, which builds its `TextPaint` with
  **no typeface**. Serif reading faces wrap into more lines than default Roboto, so the last wrapped line was clipped
  until the first keystroke triggered a real measure. `includeFontPadding` and padding were not involved
  (`setIncludePad(true)` matches the EditText).
- **Fix:** a one-hunk Kotlin `pnpm patch` (`patches/react-native-enriched-markdown@1.2.0.patch`, registered in
  `pnpm-workspace.yaml`). When the first state wrapper arrives, `EnrichedMarkdownTextInputManager.updateState` calls
  `invalidateLayout()` once, re-measuring with the real paint. No JS height hacks, and it touches no keyboard-docking code.
  It is Kotlin only, with no new `.so` (62/62 unchanged). Locked by `editor/enriched-measure-patch.test.ts`.
- **Proof:** `01-ov07a-editor-no-clip.png`: Snake Eyes opened straight from Library, no tap. The 7-line wrapped paragraph
  ends on a fully visible "she knew they had been waiting for her."

## 2. Cold start & pruning

### 2a. Boot graph (Worker 1)

- `packs/bundled-stamp.ts` (13 lines, zero JSON/zod/@noble) exports `SEED_VERSION/SEED_KEY/SEED_MS_KEY` and
  `BUNDLED_PACK_STAMP` (`2:pack-litrpg-system@2.0.0#4bcf9b8d7436,…` × 8). `sign-pack.mjs` rewrites it on signing,
  and `packs.test.ts` asserts `BUNDLED_PACK_STAMP === seedStamp(BUNDLED_PACKS)`.
- `gimmicks/catalog-seed.ts`: the fast path compares the stored stamp and returns. Only on a miss does it
  `import('./catalog-seed-install.ts')` (which holds `bundled.ts` ~205 KB, `@kn/core/gimmicks/packs`, `catalog-repo`).
  `db/catalog-repo.ts` now has `import type` only, and loads `verifySignedPack`/`semverToInt` via `await import()`
  inside `installSignedPack`. As a result, zod + `@noble/ed25519` + `@noble/hashes` are reachable only on a stamp miss.
  - **Proof:** a spy-loader test (the loader is never called on a hit), plus a source-scan test over the 6 boot-path files
    (`_layout`, `repository`, `blueprint-resolver`, `catalog-seed`, `catalog-repo`, `use-catalog`): no static value import.
  - **Not verified:** these are source-level proofs, not a Metro bundle-graph dump.
- Root tabs: `components/pager-shell.tsx` already mounted only visited tabs, but an idle warm-up mounted Notes + Search
  1.2 s after boot. That warm-up is removed; the pure helper `pager-mount.ts` is tested.
- Fonts: no boot-time custom-font scan exists (`fonts/loader.ts` only works inside import/delete handlers), so nothing to defer.
- Telemetry: `[Boot] dbOpened=…ms`, `[Boot] firstPaint=…ms` (since `_layout` module eval), `[Boot] seedCheck=…ms hit|miss`.

### 2b. Emulator cold start (release APK, `am start -W`)

| Run                                      | TotalTime              | `[Boot]` logcat                                                                                                         |
| ---------------------------------------- | ---------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| #1 clean install (stamp miss, full seed) | **916 ms**             | `[Packs] seeded 8 packs / 100 blueprints in 1011ms` · `seedCheck=1016ms miss` · `dbOpened=1441ms` · `firstPaint=1461ms` |
| #2 warm DB, stamp hit (3 runs)           | **393 / 340 / 360 ms** | `dbOpened=96–107ms` · `firstPaint=116–130ms` · `seedCheck=0ms hit`                                                      |

Earlier emulator gates logged 812–1948 ms for first launches under different conditions, so this is not a
like-for-like before/after. The handset's 1,976 ms baseline still needs a phone re-measure (§3).

### 2c. Legacy `forms/` pruning (Worker 2, per the Author's decision in session)

The brief assumed `forms/` was dead. It was live: v1 module blocks (no `blueprintId`) opened
`GimmickBlockSheet → forms/GimmickSheet`. The Author ruled: no migration, no v1 editor. Kept in its place is a read-only `LegacyPill`.

- **Deleted (1,192 lines, 21 files):** `forms/GimmickSheet.tsx` 101, `SchemaForm.tsx` 89, `form-state.ts` 130 (+test 98),
  `form-fixtures.ts` 98, `field-hints.ts` 24 (+test 33), `gimmick-sheet-types.ts` 13; `forms/controls/` Asset 62, Color 99,
  MultiSelect 31, Number 29, NumberList 62, NumberStepper 36, OptionGrid 76, Select 37, StringList 82, Text 25, Toggle 28,
  `types.ts` 9; `editor/GimmickBlockSheet.tsx` 30.
- **Relocated:** `OptionGrid` → `ui/controls/OptionGrid.tsx` (used by `gimmicks/form-fields.tsx`, `form-records.tsx`). Net −1,116 lines.
- `editor/GimmickPill.tsx`: v1 blocks render a read-only card ("Legacy v1 cue. Delete it and add a v2 cue instead.") with a danger
  **Delete** button (reusing the BlockStrip remove handler) and no modal. Keys `legacy.cue`/`legacy.delete` in en/tr/es.
- Whole branch: 58 files, +854 / −1,487.
- **Follow-up:** `moduleEnabled`/`enabledModules` props are now unused but still threaded through `BlockView`/`UnifiedBlocks`/`ChapterEditor`.

## 3. Honest self-critique (needs the physical Android 15 phone)

- **Reader 404:** the fix is proven by artifact + emulator. Confirm on the handset that a phone build made with `pnpm android:apk`
  loads Preview, and that real-GPU **3D dice** (`High` tier) now render; the emulator auto tier showed the 2D settle card.
- **Vibration:** the emulator proves the VibratorManager effect played. Actual motor feel, and behaviour with Touch feedback off,
  DND and Battery Saver, need the phone.
- **Cold start:** emulator only. Re-measure `am start -W` + `[Boot]` on the handset (baseline 1,976 ms).
- **Clip fix:** verified with the default reading face on the emulator. Spot-check a user-imported font on the phone.
- **Observed once, not reproduced:** after the first-install session the MainActivity window carried `FLAG_SECURE`
  (Master Lock off). Two fresh relaunches showed it cleared. This may be a LockGate `config === undefined` cover racing
  boot; worth a look in 07B.
- **Build environment:** `pnpm android:prebuild` + bare `gradlew` failed on Windows MAX_PATH (Sentry CMake). I re-applied
  `build-android-apk.ps1`'s `knShortCxx v4` block to `android/build.gradle` (git-ignored). That block lives only in
  the PS script, not in a config plugin.
- `adb exec-out screencap` returns black frames with host GPU. Shots were taken with `adb emu screenrecord screenshot`.

## 4. Verification matrix

| Gate                                              | Result                                                                                                                                   |
| ------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm check` (tsc ×3, ESLint, Vitest)             | ✅ 146 files / **1461** tests, 0 warnings                                                                                                |
| `pnpm build` + `bundle-report.mjs`                | ✅ reader initial JS **8.5 KB gz** (≤ 13.0); 0 `zod`/`@noble`/`ed25519` hits in `apps/reader/dist`                                       |
| `pnpm factory:critic`                             | ✅ 100 blueprints / 8 packs, 0 failing; Gate 5 **200/200**, 0 problems                                                                   |
| `gradlew bundleRelease assembleRelease`           | ✅ arm64-v8a + x86_64, 8 m                                                                                                               |
| `verify-android-artifact.mjs` AAB + APK           | ✅ **62/62** `.so` 0x4000 each; zipalign 16 KB PASS; R8 map + symbols present; reader `index.html` 1230 B + **44** JS chunks in **both** |
| Manifest (`aapt2`)                                | `targetSdkVersion 36`, `allowBackup=false`, no `enableOnBackInvokedCallback`, 0 restricted permissions                                   |
| Emulator Reader                                   | `loaded …/reader/index.html?preview=1`; **0** `asset miss`, **0** `HTTP 404`/`kn-native-load-error`                                      |
| `smoke.mjs` · `smoke-packs.mjs` · `writer:export` | ✅ 0 console errors · ✅ 6/6 · ✅                                                                                                        |
| `writer-shots.mjs` · `smoke-publish.mjs`          | ✅ 178/178 checks, 0 console errors · ✅ 32/32, 0 console/page errors                                                                    |
| `qa-shots-06.mjs`                                 | ✅ all checks, 0 page/console errors                                                                                                     |
| Emulator shutdown                                 | `adb -e emu kill`; **0** `emulator`/`qemu` processes remain                                                                              |

Note: `smoke.mjs`, `writer-shots.mjs` and `smoke-publish.mjs` only resolve the **global** `playwright` when run with `NODE_PATH="$(npm root -g)"`.

Screenshots: `01-ov07a-editor-no-clip.png` · `02-ov07a-reader-200-ok.png` · `03-ov07a-test-vibration.png`.
Logs: `%TEMP%\kn-ov07a-{prebuild,guard-neg,gradle,verify,check,qa-*}.log`.
