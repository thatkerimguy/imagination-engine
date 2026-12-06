# OVERHAUL-09: Play Store v1.0 Release Candidate (RC) & Signing Ceremony

## 0. Pre-Flight & Release Discipline

* **Branch & Base:** Ensure `07C-2.1`, `08A`, and `08B` are all merged cleanly into `main`. Cut a release branch **`release/v1.0.0-rc1`** off `main`.
* **Authoritative Runbook:** Follow **`docs/RELEASE-CHECKLIST.md`** in the repository step-by-step alongside this directive.
* **Security Rule:** Production signing keys (`prod-2026-01` Ed25519 private key, Android upload `.jks`/`.keystore`, Cloudflare R2 tokens) must **never** be committed to git, printed to stdout, or pasted into LLM prompts. Whenever a key password or offline signing step is required, **`agy` / `claude` must pause and let the user run the signing command manually**.

---

## 1. Production Pack Signing (`prod-2026-01`) & Cloudflare R2 Publish

1. **Offline Key Ceremony (User-Executed):**
   * Verify `prod-2026-01` Ed25519 keypair exists outside the repo (or generate per `docs/RELEASE-CHECKLIST.md`).
   * Register the `prod-2026-01` public key in the Reader/Writer verification keyring (retaining or retiring `dev-2026-01` per release policy).
   * Re-sign all 8 `.knpack.json` packs with `prod-2026-01` and regenerate `apps/writer/src/packs/bundled-stamp.ts`.
   * Run `pnpm factory:critic:static` (`34/34` PASS) and `pnpm factory:verify` (`8/8` `prod-2026-01` signatures + CC0 audio provenance PASS).
2. **Cloudflare R2 Upload:**
   * Upload the signed packs and `manifest.json` to the production R2 bucket per `docs/RELEASE-CHECKLIST.md`.
   * Verify public HTTPS URLs return `200 OK` with matching SHA-256 and valid Ed25519 signatures.

---

## 2. Signed Universal Android App Bundle (`.aab`) & Artifact Audit

1. **Version & Metadata Check (`apps/writer/app.json`, `android/app/build.gradle`):**
   * Confirm `version: "1.0.0"`, incremented `versionCode`, `targetSdkVersion = 36`, and `dev.kinetic.writer` application ID.
   * Confirm `SENTRY_*` env vars are explicitly configured (or cleanly unset if Sentry is disabled for RC1).
2. **Build Universal `.aab` (and Matching `.apk` for Handset Smoke):**
   * Run the production `.aab` build (`./gradlew bundleRelease` / `pnpm android:aab`) signed with the Play Upload Keystore.
   * Run `node scripts/verify-android-artifact.mjs` on the release artifact:
     * `zipalign -P 16` PASS
     * `100%` of `.so` libraries aligned at `0x4000` (16 KB)
     * `assets/reader/index.html` + all lazy Reader chunks + CC0 audio assets present
     * `com.android.billingclient:billing` `8.0+` / `9.1.0` confirmed
     * Zero `__DEV__` billing toggles or debug flags active.

---

## 3. Final 5-Minute Physical Handset Smoke (Redmi Note 12 `b7458278`)

Install the release build on Redmi Note 12 and verify every critical user path end-to-end:

1. **Cold & Warm Launch:** `firstPaint < 400 ms`, `0` crashes/ANRs.
2. **Authoring Flow:** Create a book → write prose → insert `"Start Here"` effect + Scene Break atmosphere → test above-card line insertion → test `Move Up` / `Move Down` on list fields (zero accidental deletions).
3. **Preview & Pacing:** Test `Preview from here` and `Preview from start` → confirm Kestrel 9 finishes before 3D Dice roll, Royal Decree has zero tile seams, Editor's Footnote pill is clean, and Layer 2 CC0 audio crossfades smoothly.
4. **Localization:** Switch language `EN → TR → ES → EN` and confirm zero untranslated keys or clipped labels.
5. **Play Billing (`studio_unlock`):** Verify locked badges, `UpgradeSheet` localized price display, and Play Closed Testing license-tester purchase + restore flow.

---

## 4. Play Console Closed Testing & Final Tag

1. **Play Console Upload:** Upload the verified `.aab` to the **Closed Testing** track, complete Data Safety declarations (offline-first, zero personal data collected, Play Billing transactions handled by Google Play), and verify Store Listing assets.
2. **Final Release Record:**
   * Write `docs/handoffs/HANDOFF-RELEASE-v1.0.0-RC1.md` recording exact commit hash, artifact SHA-256, `verify-android-artifact.mjs` output, and handset smoke results.
   * Merge `release/v1.0.0-rc1` to `main` and tag **`v1.0.0-rc1`**.