# Android Release Rules (v1.0 — Android-Only Scope)

- **Target SDK & Alignment:** Target Android 16 (API 36). Preserve `62/62` native `.so` binaries at
  16 KB (`0x4000`) alignment. Zero new native npm dependencies and zero new `.so` binaries.
- **Canonical Release Build:** Always build release APKs via `pnpm android:apk` (the same path the
  Author uses). Always unset `SENTRY_*` environment variables before building so Sentry CLI never
  attempts network source-map uploads.
- **Offline Reader Asset Guard:** `assets/reader/` must match the split WebViewAssetLoader bundle
  (`https://appassets.androidplatform.net/reader/`) and pass `verifyKnReaderAssets` in Gradle.
- **Manifest & Privacy:** Keep `allowBackup="false"` and `0` restricted permissions.
- **Artifact & Emulator Verification:**
  1. Run `node scripts/verify-android-artifact.mjs` after every release APK build to assert `62/62`
     16 KB alignment and all lazy JS chunks.
  2. Smoke-test on `kn_api36_16k` emulator (clean install `firstPaint < 400 ms`, `0` ANRs on Preview,
     resting `bespoke-3d` plaque), then cleanly stop the emulator (`adb -e emu kill`).
- **Windows Isolation:** Never run Gradle (`pnpm android:apk`) or the Android emulator concurrently
  with Vitest, Playwright, or browser verification. Never commit `apps/writer/android/` or keystores.
