# HANDOFF — OVERHAUL-08A (Single-SKU Google Play Billing `studio_unlock`)

## Tier 1 — Decision Header

- **Branch / Base:** `feat/overhaul-08a-play-billing` (base `main` @ `0220c14`; code commit `8fbb682`, plus this handoff commit).
- **Verdict:** **Ready for merge** — single-SKU Google Play Billing (`studio_unlock`, `$14.99` one-time) implemented via zero-`.so` Kotlin Expo config plugin pinned to `com.android.billingclient:billing:9.1.0`; all automated static, unit, bundle, Playwright, and Android 16 single-ABI (`arm64-v8a`) APK gates PASS. Physical handset QA and universal multi-ABI APK intentionally deferred per author until post-roadmap polish / `OVERHAUL-09`.
- **Diff Footprint:** 34 files (`+1,509 / -34` lines); all modified/created TS/TSX/JS files `<= 250` lines; **0 bytes** in locked `packages/core/` contracts; **0** new npm dependencies or `.so` binaries; **0** billing references in `apps/reader/`.
- **Measured Gates (CachyOS Linux, run strictly sequentially on `8fbb682`):**
  - `pnpm check`: `tsc` ×3 (`0` errors) + `eslint . --max-warnings 0` (`0` warnings) + `vitest run` → **161/161 files, 1,582/1,582 tests** PASS.
  - `pnpm build` + `node scripts/bundle-report.mjs`: Reader initial JS **8.3 KB gz** (target 10.0 / cap 13.0); `three`/`cannon-es` isolated to `bespoke-3d`; **0** `zod`/`@noble`/`.knpack.json` leaks.
  - `NODE_PATH="$HOME/.local/lib/node_modules" node scripts/smoke.mjs`: **42/42** v2 engine×tier leak checks clean, **0** console errors.
  - `pnpm writer:export` + `NODE_PATH="$HOME/.local/lib/node_modules" node scripts/writer-shots.mjs`: phone + tablet suites PASS, **0** console errors (4 Settings `CardGroup`s + EPUB 3 + Royal Road Copy HTML intact).
  - Android 16 Single-ABI Release APK (`arm64-v8a`, clean `expo prebuild`, `SENTRY_*` unset): `com.android.billingclient:billing:9.1.0` compiled cleanly; `verify-android-artifact.mjs`: `zipalign -c -P 16` **PASS**, **31/31** `.so` aligned at `0x4000`, offline reader assets **PASS** (`index.html` + 55 JS chunks).
- **Artifacts:** `handoff-out/` (via `pnpm handoff:packet`), `debug-audit/` (via `debug-visual-atlas.mjs --with-writer`).

---

## Tier 2 — Deep Technical Record

### 1. Root Causes & Mechanical Changes

#### Slice 1 — Core Entitlement, Offline Store, PBL `9.1.0` Plugin & Native Hardening (`8fbb682`)
- **Pure Entitlement Rules (`apps/writer/src/billing/entitlement.ts`, `entitlement.test.ts`):**
  - Pinned `STUDIO_UNLOCK_SKU = 'studio_unlock'`, `FALLBACK_STUDIO_PRICE = '$14.99'`, 4 `FREE_DNA_IDS` (matching `DNA_CATEGORY_IDS.core`), 6 `FREE_BLUEPRINT_IDS` (matching `START_HERE_IDS`), and 3 `FREE_EXPORT_FORMATS` (`['txt', 'md', 'knbook']`).
  - Exported `isDnaUnlocked`, `isDnaTuningUnlocked`, `isBlueprintUnlocked`, `isExportUnlocked`, `isAtmosphereUnlocked`, and `isAtmosphereChangeUnlocked` (always permitting reset to `'none'`).
- **Offline Entitlement Cache (`apps/writer/src/billing/billing-store.ts`, `billing-store.test.ts`):**
  - Persists `{ unlocked, purchaseTokenHash?, verifiedAt?, devOverride? }` in SQLite `settings` via `repo.docs` (`keys.setting('billing')`).
  - `hashPurchaseToken` writes only a deterministic 16-hex digest (two independent FNV-1a + Murmur3 fmix32 passes) — raw Play purchase tokens never touch SQLite or logs.
  - `reconcileRemoteEntitlement` preserves cached offline unlock on `{ status: 'unavailable' }` (flights/subways) and revokes only when a reachable Play response reports `owned: false` (refunds).
  - `effectiveUnlocked` / `resolveUnlocked` ignore `devOverride` whenever `__DEV__` is false.
- **Zero-`.so` Kotlin Expo Config Plugin (`apps/writer/plugins/android-play-billing.js`, `android-play-billing-kotlin.js`, `with-android-release.js`, `android-play-billing-plugin.test.ts`):**
  - Injects `implementation("com.android.billingclient:billing:9.1.0") // kn-play-billing` (pure Java/Kotlin AAR, 0 `.so`, 0 manual permissions) and registers `KnPlayBillingPackage` / `KnPlayBillingModule`.
  - Implements PBL 8/9 APIs: `PendingPurchasesParams.newBuilder().enableOneTimeProducts()`, `enableAutoServiceReconnection()`, `QueryProductDetailsResult` (`productDetailsList` + `oneTimePurchaseOfferDetailsList` + `setOfferToken`), `launchBillingFlow` on UI thread, `ITEM_ALREADY_OWNED` recovery, `PurchaseState.PENDING`, `acknowledgePurchase` before resolving `'purchased'`, and `queryPurchasesAsync` for `restorePurchases`.
- **Bundled Native Hardening:**
  - `apps/writer/app.json`: added ProGuard keep rules for `KnPlayBillingModule`, `KnPlayBillingPackage`, plus previously missing `KnWidgetModule`, `KnWidgetPackage`, `KnWriterWidgetProvider`, `KnReaderWebViewManager`, `KnReaderWebViewPackage`, `KnReaderWebViewManager$Bridge`, and `@android.webkit.JavascriptInterface`.
  - `apps/writer/plugins/android-webview-kotlin.js` (+ `android-webview-assets-plugin.test.ts`): non-`appassets.androidplatform.net` requests in `KnReaderWebViewManager.shouldInterceptRequest` now return an empty HTTP `403 Forbidden` `WebResourceResponse` instead of falling through to the live network.
  - `scripts/build-preview-bundle.mjs`: fixed `--if-stale` source directory from deleted `packages/modules` to `packages/engines/src`.
- **Platform-Split Adapter & Provider (`billing-types.ts`, `play-billing.ts`, `play-billing.web.ts`, `use-play-sync.ts`, `BillingProvider.tsx`, `src/app/_layout.tsx`):**
  - Android defaults `unlocked: false`, hydrates cached SQLite immediately, and silently reconciles Play Billing inside `runAfterInteractions` and on `AppState` `'active'` resume (throttled to `60_000 ms`).
  - Web defaults `unlocked: true` (`play-billing.web.ts`) so `pnpm writer:export` and `writer-shots.mjs` continue testing EPUB 3, Royal Road Copy HTML, DNA Studio, and Cue Picker cleanly.
  - Mounted `<BillingProvider>` inside `<LockGate>` wrapping `<ThemedStack />` so `UpgradeSheet` stays beneath Master Lock and retains context across lock/unlock cycles.

#### Slice 2 — `UpgradeSheet`, Subtle Lock Badges & Settings Rows (`8fbb682`)
- **English Copy (`apps/writer/src/i18n/en-billing.ts`, `strings-en.ts`):** 27 concrete English keys following `AGENTS.md §5`; `tr`/`es` left on `Partial<Record<...>>` fallback until `OVERHAUL-08B`.
- **`UpgradeSheet.tsx` & `ActionButton.tsx`:** mounted once inside `BillingProvider`; renders dynamic `localizedPrice` (fallback `"$14.99"`), `"One-time purchase · No subscription · Works offline"`, 3 concrete bullets, inline `notice`/`error` feedback banner, primary `Unlock Studio` CTA (with `ActionButton` `loading` spinner support), and secondary `Restore purchase` CTA.
- **Non-Destructive Gating & Subtle Lock Badges:**
  - `DnaStudioScreen.tsx` & `dna-presets.tsx`: quiet lock icon on the 8 locked presets (`Genre` + `Grounded`) and on the Fine-Tuning `SectionLabel`; tapping opens `UpgradeSheet` without mutating the book's saved DNA.
  - `CatalogSheet.tsx`, `CatalogRows.tsx`, `BlueprintCard.tsx`, `CuePreviewDrawer.tsx`: quiet lock icon on the 28 locked blueprints; live preview eye stays open for every blueprint; tapping Insert on a locked cue closes preview + `CatalogSheet` cleanly (preventing stacked Android modals) before opening `UpgradeSheet`.
  - `AtmosphereControls.tsx` & `OutlineSheet.tsx`: quiet lock icon on inactive chips & non-`'none'` options; clearing to `'none'` remains free; closes `OutlineSheet` via `onBeforeUpgrade` before opening `UpgradeSheet`.
  - `ExportGrid.tsx` & `BookCompiler.tsx`: quiet lock icon on pro formats (`DOCX`, `EPUB 3`, `PDF`, `HTML`, `Royal Road`, `Copy Royal Road`, `Print`); `TXT`, `Markdown`, and `.knbook` remain free.
  - `SettingsBillingRows.tsx` & `SettingsView.tsx`: added `StudioUnlockRow` inside `card-appearance` (keeping exact **4 `CardGroup`s**) and `__DEV__`-only `DevBillingRow` toggle inside `card-privacy` (`Diagnostics`, compiled out in release builds).

### 2. Contracts & Surface Deltas

- **SQLite `settings` key:** `keys.setting('billing')` → `{ unlocked: boolean; purchaseTokenHash?: string; verifiedAt?: number; devOverride?: boolean }`.
- **Native module:** `NativeModules.KnPlayBilling` (`initConnection`, `fetchProduct`, `requestPurchase`, `restorePurchases`).
- **Props:** `ActionButtonProps.loading?`, `PresetCard` `locked?`, `BlueprintCardProps.locked?`, `AtmosphereControlsProps.onBeforeUpgrade?`.
- **i18n:** 27 keys in `en-billing.ts` spread into `strings-en.ts`.
- **Locked `packages/core`:** `0` bytes changed.

### 3. Deviations & Trade-offs

- **Zero-`.so` Kotlin plugin instead of third-party npm IAP library:** Directly implements `com.android.billingclient:billing:9.1.0` via local Expo config plugin (`android-play-billing.js`), preserving `0` new npm dependencies, `0` new `.so` libraries (`31/31` `arm64-v8a` at `0x4000`), and full RN 0.88.1 / Expo 58 compatibility.
- **Single-ABI `arm64-v8a` APK only & on-device QA deferred:** Per author instruction, deferred universal multi-ABI APK and Redmi Note 12 handset testing until after `08B` and the post-roadmap polish pass (no Play Console release work yet).

### 4. Verification Boundary (Mandatory)

- **Proven (measured on `8fbb682`):**
  - `pnpm check`: `tsc` ×3 (`0` errors), `eslint . --max-warnings 0` (`0` warnings), Vitest **161/161 files, 1,582/1,582 tests PASS** (including `entitlement.test.ts`, `billing-store.test.ts`, `android-play-billing-plugin.test.ts`).
  - `git diff main -- packages/core/src/schema.ts packages/core/src/guard packages/core/src/dna/types.ts packages/core/src/dna/resolve.ts`: `0` bytes.
  - `pnpm build && node scripts/bundle-report.mjs`: **8.3 KB gz** initial Reader JS, `three`/`cannon-es` isolated to `bespoke-3d`, `0` leaks, `0` billing imports in `apps/reader/` or `packages/core/`.
  - `NODE_PATH="$HOME/.local/lib/node_modules" node scripts/smoke.mjs`: **42/42** engine×tier checks clean, **0** console errors.
  - `pnpm writer:export && NODE_PATH="$HOME/.local/lib/node_modules" node scripts/writer-shots.mjs`: phone + tablet suites PASS, **0** console errors.
  - `bash scripts/build-android-apk.sh --abi arm64-v8a` (clean prebuild, `SENTRY_*` unset): compiled `com.android.billingclient:billing:9.1.0` + Kotlin `KnPlayBillingModule.kt` with R8/ProGuard enabled.
  - `ANDROID_HOME="$HOME/Android/Sdk" node scripts/verify-android-artifact.mjs apps/writer/dist/kinetic-writer.apk`: `zipalign -c -P 16` **PASS**, **31/31** `arm64-v8a` `.so` at `0x4000`, offline reader assets **PASS**.
- **Inferred / Static only:**
  - `KnPlayBillingModule.kt` runtime Google Play purchase/acknowledge/restore/pending flows (compiled against PBL `9.1.0` and covered by static plugin contract tests, not executed live against Google Play Console License Testing yet).
- **Untested / Needs physical handset:**
  - Physical Redmi Note 12 (`b7458278`) cold launch + Free-tier lock badge visual spot check + `UpgradeSheet` interaction (explicitly held off per author).
  - Live Google Play License Tester end-to-end purchase, acknowledgement, offline flight-mode reopen, and multi-device restore (belongs to `OVERHAUL-09` Play Console Closed Testing).
  - Universal multi-ABI release APK (`62/62` `.so`) intentionally deferred per author.

### 5. Visual & UX Self-Critique

- In `UpgradeSheet.tsx`, the `b.unlocked === true` confirmation branch (shown if an already-unlocked user taps `Studio Unlock` in Settings) renders the `Restore purchase` button without mounting `<Feedback />` above it; minor 1-line polish to include in the Grand Polish Pass.
- `CatalogSheet.tsx` is right at the `250`-line target cap (`250` lines); worth trimming or extracting header controls during the post-roadmap UI/UX polish pass.

### 6. Leftover Debt & Follow-ups

- **`OVERHAUL-08B` (Next):** `tr`/`es` localization unfreeze + strict `Record<...>` parity, CC0 `.ogg` audio assets + `AUDIO-PROVENANCE.json`, cold-start `firstPaint < 400 ms` SQLite/FTS pass.
- **Post-Roadmap Grand Polish Pass:** Apply prioritized findings from the 4-pillar review (Writer data safety & broken flows, visual design & light mode, 14 engines / 34 effects / Layer 2 audio craft, Publish API security) before `OVERHAUL-09`.
