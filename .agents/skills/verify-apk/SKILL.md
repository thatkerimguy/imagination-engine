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
4. Boot `kn_api36_16k`, install the release APK cleanly, verify `firstPaint < 400 ms`, `0` ANRs on Live Preview, and rendered `bespoke-3d` resting plaque.
5. Cleanly shut down the emulator (`adb -e emu kill`).
