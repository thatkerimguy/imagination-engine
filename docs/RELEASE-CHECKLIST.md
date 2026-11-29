# Release Checklist — Kinetic Writer (Play Store RC)

One page, in order. PowerShell, repo root. Every step is auditable and nothing secret ever enters git
(`.gitignore` blocks `*.knkey`, `kn-pack-*.key`, `apps/writer/.keystore/`, `.env*`).

## 1. Offline `prod-2026-01` pack-key ceremony (once per key, ~5 min)

1. On a trusted machine, write the seed to a vault path **outside** the repo (the script refuses
   anything inside the repo or current folder, refuses to overwrite, and never prints the seed):

   ```powershell
   node scripts/gimmick-factory/provision-prod-key.mjs --out D:\vault\kn-prod-2026-01.knkey
   ```

2. Paste the printed public-key line into `packages/core/src/gimmicks/pack-keys.ts` under
   `DEFAULT_PACK_PUBLIC_KEYS` (public half only), commit, and ship that build **before** any
   prod-signed pack is published (older apps reject unknown keys with `UNKNOWN_KEY`).
3. Sign, then clear the variable in the same line (the script prints this exact command):

   ```powershell
   $env:KN_PACK_SIGNING_KEY_HEX=(Get-Content 'D:\vault\kn-prod-2026-01.knkey'); pnpm factory:sign -- --key-id prod-2026-01; Remove-Item Env:KN_PACK_SIGNING_KEY_HEX
   ```

4. `pnpm factory:verify` and `pnpm factory:critic` must be 100 % green. Move the vault file offline.

## 2. Cloudflare R2 pack hosting

1. Bucket: `wrangler r2 bucket create kn-packs`; attach a custom domain (https only — the Writer
   rejects any non-https manifest or pack URL).
2. CORS: allow `GET` + `HEAD` from `*` (packs are public, signed, and contain no user data).
3. Dry run (default; verifies every signature + sha256 first, prints sizes and cache headers):

   ```powershell
   node scripts/gimmick-factory/upload-r2.mjs --prefix packs/v2/
   ```

4. Publish: `node scripts/gimmick-factory/upload-r2.mjs --apply --bucket kn-packs --prefix packs/v2/`.
   Packs upload first (`public, max-age=31536000, immutable`), `manifest.json` last
   (`public, max-age=300`). Dev-signed packs are refused without `--allow-dev-key` (staging only).
5. Re-run `node scripts/smoke-packs.mjs` (local R2 stand-in: valid install, tampered + unknown-key
   rejection with 0 rows) and point a test phone at the real manifest URL in
   Settings › Publishing › Gimmick packs.

## 3. Play Console build & signing

1. Bump `version` + `android.versionCode` in `apps/writer/app.json`.
2. Unset `SENTRY_AUTH_TOKEN`, `SENTRY_ORG`, `SENTRY_PROJECT` unless source-map upload is intended.
3. Build: `pnpm build:preview-assets`; `pnpm android:prebuild`; then in `apps/writer/android`
   `.\gradlew.bat bundleRelease --no-daemon` (all ABIs for the store), or `eas build -p android`
   with the EAS-managed upload key. The local `.keystore/local-release.jks` is for sideloads only —
   use the Play upload key (enrol in Play App Signing) for the store `.aab`.
4. `node scripts/verify-android-artifact.mjs <aab> <apk>`: exit 0, every `.so` 16 KB aligned
   (`0x4000`), `targetSdkVersion=36`, `allowBackup=false`, 0 restricted permissions.

## 4. Data safety form

- **Data collected by default: none.** No account, no analytics, no ads SDK; books live on-device
  (SQLite) and backups are user-initiated files.
- **Crash reports: optional, off by default** (Settings toggle). If enabled: "App info and
  performance › Crash logs", not linked to identity, not shared, encrypted in transit.
- **Publishing** sends the author's chosen book to the author's own publish endpoint only when they
  tap Publish ("User content", user-initiated, not used for tracking).
- Pack downloads only happen after the author sets a manifest URL; no identifiers are sent.

## 5. Five-minute physical-handset check (real Android phone, USB debugging on)

1. `adb install -r app-release.apk`; cold start; no crash dialog.
2. `adb logcat -d | Select-String '\[Packs\] seeded'` → 8 packs / 100 blueprints; note the ms.
3. Snake Eyes → ⚡ Insert Cue → Hub → `Mystery & Noir` → Back → `Documents & Seals` →
   Grounded filter → search `barometer` → Gimmick packs (8 Verified).
4. Live Preview: dice settle on the felt plaque (3D on real GPUs), `foia-memo` redactions reveal on tap.
5. Gesture-nav: tap the bottom formatting-toolbar icons with the keyboard closed; Settings › Language
   › Türkçe → Help and a note are fully Turkish; switch back to System.
