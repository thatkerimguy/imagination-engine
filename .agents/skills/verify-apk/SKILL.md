---
name: verify-apk
description: Build the Android 16 release APK sequentially, verify 16 KB ELF alignment and reader assets, and run the kn_api36_16k emulator smoke check.
---
# Verify Android Release APK Skill

Always execute these steps **strictly sequentially** on Windows (never overlap with Vitest, Playwright, or Browser checks):

1. Unset Sentry env vars in the build shell (`Remove-Item Env:SENTRY_* -ErrorAction SilentlyContinue`).
2. Build the release APK using `pnpm android:apk`.
3. Verify the built artifact with `node scripts/verify-android-artifact.mjs`:
   - Assert `62/62` `.so` libraries have 16 KB (`0x4000`) alignment.
   - Assert `assets/reader/` contains all split offline reader lazy JS chunks.
4. For physical handset (`adb -s <serial>`) or `kn_api36_16k` emulator smoke checks, install with `adb install -r apps/writer/dist/kinetic-writer.apk` and launch **`dev.kinetic.writer/.MainActivity`** (`am force-stop dev.kinetic.writer` → `am start -W -n dev.kinetic.writer/.MainActivity`). Verify `firstPaint`, `0` crashes/ANRs on Live Preview, and rendered `bespoke-3d` resting plaque.
5. Cleanly shut down the emulator (`adb -e emu kill`).
