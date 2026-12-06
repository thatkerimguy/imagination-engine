# OVERHAUL-08A: Single-SKU Google Play Billing (`studio_unlock`)

## 0. Pre-Flight & 2-Pane Execution Discipline

* **Branch & Base:** Ensure `feat/overhaul-07c2-dnas-3layer-ux-audio` (`07C-2` + `07C-2.1`) is merged to `main`. Cut a fresh branch **`feat/overhaul-08a-play-billing`** off `main`.
* **2-Pane Hyprland Loop:**
  * **`agy` (Left Pane — Orchestrator):** Reads this directive + `docs/ARCHITECTURE-STATE.md`, writes scoped slices into `docs/ACTIVE-TASK.md`, audits `git diff`, and gates commits.
  * **`claude` (Right Pane — Worker):** Executes `docs/ACTIVE-TASK.md` using `.claude/agents/builder-sonnet.md` and `.claude/agents/qa-runner.md`, running `/clear` between slices.
* **Hard Invariants:**
  * **Core Schema Lock:** `0` bytes changed in `packages/core/src/schema.ts`, `packages/core/src/guard/`, `packages/core/src/dna/types.ts`, and `packages/core/src/dna/resolve.ts`.
  * **Reader Bundle Budget:** Initial Reader JS `<= 10.0 KB gz` target (`13.0 KB` hard cap); `0` billing/IAP imports anywhere in `apps/reader/`.
  * **Android 16 (API 36) & 16 KB Page Size:** `targetSdkVersion = 36`, `zipalign -P 16` PASS, and `100%` of `.so` libraries aligned at `0x4000`.
  * **Play Billing Library `8.0+` (`9.1.0` recommended):** Billing Library 7 is past Google Play's cutoff. Any React Native / Expo IAP dependency added must ship PBL 8 or 9 natively.
  * **i18n:** English (`apps/writer/src/i18n/en-*.ts`) only; keep `tr`/`es` on `Partial<Record<...>>` English fallback until `08B`.

---

## 1. Product Model: Free vs. `studio_unlock` ($14.99 One-Time)

* **SKU ID:** `studio_unlock` (non-consumable one-time in-app product on Google Play; zero subscriptions, zero user accounts, zero backend auth required).
* **Always Free (No Paywall Friction):**
  * Full offline Chapter Editor (unlimited books, chapters, notes, Story Bible `@` links, backup/restore, external folder mirror, Library Repair).
  * **4 Core Book Styles (Visual DNAs):** `editorial-minimal`, `noir-rain`, `holographic-system`, `classified-dossier`.
  * **6 "Start Here" Story Effects:** `cyberbrain-link`, `police-dossier`, `system-notification`, `dice-throw-3d`, `wax-seal-letter`, `editors-footnote`.
  * **Basic Exports:** Plain Text (`.txt`), Markdown (`.md`), and offline Reader Preview.
* **Unlocked by `studio_unlock`:**
  * All **12 Book Styles** (unlocks the 4 Genre + 4 Grounded presets + full custom fine-tuning).
  * All **34 Story Effects** across all 8 packs + all **18 Layer 2 Scene Atmosphere** presets.
  * **Publishing Exports:** EPUB 3 (`.epub`), DOCX (`.docx`), Print-ready PDF (`.pdf`), HTML, and Royal Road export.
* **Graceful Downgrade / Non-Destructive Rule:**
  * Existing books or chapters that already contain a pro effect or pro Book Style remain 100% readable, editable, and previewable—never lock a user out of their own manuscript. Only *newly applying* a locked preset/effect or *running* a pro export opens the upgrade sheet.

---

## 2. Billing Architecture & Offline Entitlement (`apps/writer/src/billing/`)

Create a clean, isolated billing module with zero `@kn/core` or `apps/reader` coupling:

1. **Pure Entitlement Logic (`entitlement.ts` + `entitlement.test.ts`):**
   * Pure TypeScript module (no `react-native` imports so Vitest runs cleanly in Node).
   * Exports `FREE_DNA_IDS`, `FREE_BLUEPRINT_IDS`, `FREE_EXPORT_FORMATS`, `isDnaUnlocked(id, unlocked)`, `isBlueprintUnlocked(id, unlocked)`, `isExportUnlocked(format, unlocked)`, and `isAtmosphereUnlocked(unlocked)`.
2. **Native Play Billing Adapter (`play-billing.ts` & `play-billing.web.ts`):**
   * Integrate a PBL `8.0+` compatible React Native / Expo IAP package (verify exact `com.android.billingclient:billing` version in `android/app/build.gradle` / Gradle dependency tree).
   * Handle the full lifecycle cleanly: `initConnection()`, `fetchProducts(['studio_unlock'])`, `requestPurchase('studio_unlock')`, `acknowledgePurchaseAndroid()` (mandatory within 3 days or Play auto-refunds), and `restorePurchases()` (`getAvailablePurchases()`).
   * `play-billing.web.ts` provides a safe no-op / dev-toggle stub so web builds (`pnpm writer:export`) and Playwright shots (`writer-shots.mjs`) never crash.
3. **Offline Entitlement Cache (`billing-store.ts`):**
   * Persist `{ unlocked: boolean, purchaseTokenHash?: string, verifiedAt?: number }` in SQLite settings (`settings-adapter.ts`) so offline authors keep full access on flights/subways without network calls.
   * Silently reconcile `getAvailablePurchases()` on app foreground when online to catch refunds or multi-device restores.
   * Include a `__DEV__`-only toggle in Settings (`Diagnostics`) to test Free vs. Unlocked states on debug builds (strictly stripped in release builds).

---

## 3. Author-Friendly Upgrade UI (`apps/writer/src/billing/UpgradeSheet.tsx`)

1. **`UpgradeSheet.tsx`:**
   * Clean, calm modal sheet triggered whenever a Free user taps a locked Book Style, locked Story Effect, locked Atmosphere preset, or Pro Export format.
   * Shows:
     * One-time price fetched dynamically from Google Play (`localizedPrice`, fallback `"$14.99"` offline) — explicitly stating **"One-time purchase · No subscription · Works offline"**.
     * Concise 3-bullet value summary (12 Book Styles, 34 Story Effects + Scene Atmosphere, EPUB/DOCX/PDF export).
     * Primary CTA: **`Unlock Studio`** + secondary **`Restore purchase`** button.
     * Clear offline/error states (e.g., Play Store unavailable, purchase cancelled, pending payment).
2. **Subtle Lock Badges:**
   * Add a quiet, non-intrusive lock/sparkle badge on locked cards in `DnaStudioScreen.tsx`, `CatalogHub.tsx` / `CatalogListPage.tsx`, `AtmosphereControls.tsx`, and `ExportGrid.tsx`.
   * Add a **`Studio Unlock`** row in `Settings` (showing `"Unlocked"` with a checkmark once purchased, or `"Unlock Studio"` + `"Restore purchase"` when free).

---

## 4. Sequential Verification & Gen 2 Handoff

Run all gates **strictly sequentially** (never overlap Gradle with Vitest or Playwright):

1. **Static, Unit & Bundle Gates:**
   * `pnpm check` (`tsc` ×3, `eslint . --max-warnings 0`, all Vitest suites including new `entitlement.test.ts`).
   * Verify `git diff main -- packages/core/src/schema.ts packages/core/src/guard packages/core/src/dna/types.ts packages/core/src/dna/resolve.ts` is `0` bytes.
   * `pnpm build && node scripts/bundle-report.mjs` (Initial Reader JS `<= 10.0 KB gz`).
2. **Browser Smoke & Writer Shots:**
   * `node scripts/smoke.mjs` (`0` console errors).
   * `pnpm writer:export && node scripts/writer-shots.mjs` (phone + tablet PASS, `0` console/page errors).
3. **Universal Android 16 Release APK & Billing Dependency Audit:**
   * Unset `SENTRY_*`, build universal release APK (`pnpm android:apk`), and run `node scripts/verify-android-artifact.mjs apps/writer/dist/kinetic-writer.apk` (`zipalign -P 16` PASS, `100%` `.so` at `0x4000`).
   * Verify Gradle resolved `com.android.billingclient:billing:8.*` or `9.*` (never `7.*`).
   * Install on Redmi Note 12 (`b7458278`) and confirm `dev.kinetic.writer/.MainActivity` launches with `0` crashes, Free vs. Locked badges render cleanly, and `UpgradeSheet` opens smoothly.
4. **Commit-First Handoff Packet:**
   * Write `docs/handoffs/HANDOFF-OVERHAUL-08A.md` (with explicit `Proven / Inferred / Untested` Verification Boundary) and **commit on `feat/overhaul-08a-play-billing` first**.
   * Run `node scripts/debug-visual-atlas.mjs --with-writer` and `pnpm handoff:packet`.