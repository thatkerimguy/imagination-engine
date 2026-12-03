#!/usr/bin/env bash
# Builds the Kinetic Writer release APK locally with Gradle (no EAS) on Linux.
# Mirror of scripts/build-android-apk.ps1 (minus the Windows knShortCxx MAX_PATH hack).
#
# Usage: scripts/build-android-apk.sh [--abi <arm64-v8a|armeabi-v7a|x86_64|x86>] [--skip-prebuild] [--install]
set -euo pipefail

ABI=all
SKIP_PREBUILD=0
INSTALL=0
while [ $# -gt 0 ]; do
  case "$1" in
    --abi) ABI="${2:?--abi needs a value}"; shift 2 ;;
    --skip-prebuild) SKIP_PREBUILD=1; shift ;;
    --install) INSTALL=1; shift ;;
    *) echo "ERROR: unknown argument: $1" >&2; exit 1 ;;
  esac
done
case "$ABI" in all | arm64-v8a | armeabi-v7a | x86_64 | x86) ;; *) echo "ERROR: invalid --abi: $ABI" >&2; exit 1 ;; esac

step() { printf '\n==> %s\n' "$1"; }
fail() { printf 'ERROR: %s\n' "$1" >&2; exit 1; }

# Always run from the repo root, regardless of cwd.
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
WRITER="$ROOT/apps/writer"
ANDROID_DIR="$WRITER/android"
KEY_DIR="$WRITER/.keystore"
DIST="$WRITER/dist"
SDK_PACKAGES=(platform-tools "platforms/android-35" "build-tools/35.0.0")
cd "$ROOT"

# Sentry CLI must never attempt network source-map uploads.
for v in $(compgen -e | grep '^SENTRY_' || true); do unset "$v"; done

# ── JDK 17 ─────────────────────────────────────────────────────────────────────────────────
step 'Checking JDK 17'
export JAVA_HOME="${JAVA_HOME:-/usr/lib/jvm/java-17-openjdk}"
[ -x "$JAVA_HOME/bin/java" ] && [ -x "$JAVA_HOME/bin/javac" ] || fail "JDK not found at $JAVA_HOME. Install JDK 17 or set JAVA_HOME."
jline="$("$JAVA_HOME/bin/java" -version 2>&1 | head -n 1)"
[[ "$jline" =~ version\ \"17 ]] || fail "JAVA_HOME is not JDK 17: $jline"
export PATH="$JAVA_HOME/bin:$PATH"
echo "JDK 17: $JAVA_HOME"

# ── Android SDK ────────────────────────────────────────────────────────────────────────────
step 'Checking Android SDK'
export ANDROID_HOME="${ANDROID_HOME:-$HOME/Android/Sdk}"
export ANDROID_SDK_ROOT="$ANDROID_HOME"
export PATH="$ANDROID_HOME/platform-tools:$ANDROID_HOME/cmdline-tools/latest/bin:$PATH"
missing=()
for p in "${SDK_PACKAGES[@]}"; do [ -d "$ANDROID_HOME/$p" ] || missing+=("$p"); done
if [ "${#missing[@]}" -gt 0 ]; then
  fail "Missing SDK packages under $ANDROID_HOME: ${missing[*]}. Install them with sdkmanager (e.g. sdkmanager \"platforms;android-35\" \"build-tools;35.0.0\" platform-tools)."
fi
echo "Android SDK: $ANDROID_HOME"

# ── Offline preview bundle + prebuild ──────────────────────────────────────────────────────
step 'Building the built-in offline reader (pnpm build:preview-bundle)'
pnpm build:preview-bundle

if [ "$SKIP_PREBUILD" -eq 0 ] || [ ! -d "$ANDROID_DIR" ]; then
  step 'Generating the Android Gradle project (expo prebuild --clean)'
  CI=1 EXPO_NO_GIT_STATUS=1 pnpm --filter '@kn/writer' exec expo prebuild --platform android --clean
fi

# `prebuild --clean` wipes android/app/src/main/assets/reader/; restore the split offline reader.
step 'Copying the split offline reader into assets/reader (pnpm build:preview-assets)'
pnpm build:preview-assets
printf 'sdk.dir=%s\n' "$ANDROID_HOME" > "$ANDROID_DIR/local.properties"

# ── Local release signing (git-ignored keystore) ───────────────────────────────────────────
step 'Wiring local release signing'
JKS="$KEY_DIR/local-release.jks"
PROPS="$KEY_DIR/local-release.properties"
if { [ -f "$JKS" ] && [ ! -f "$PROPS" ]; } || { [ ! -f "$JKS" ] && [ -f "$PROPS" ]; }; then
  echo "error: only one of $JKS / $PROPS exists; refusing to regenerate (would lose the signing key)." >&2
  exit 1
fi
if [ ! -f "$JKS" ] && [ ! -f "$PROPS" ]; then
  mkdir -p "$KEY_DIR"
  KN_STORE_PASS="$(LC_ALL=C tr -dc 'A-Za-z0-9' < /dev/urandom | head -c 24 || true)"
  export KN_STORE_PASS
  "$JAVA_HOME/bin/keytool" -genkeypair -storetype PKCS12 -keystore "$JKS" \
    -alias kinetic-local -keyalg RSA -keysize 2048 -validity 10000 \
    -storepass:env KN_STORE_PASS -keypass:env KN_STORE_PASS \
    -dname 'CN=Kinetic Writer (local), O=Local build' > /dev/null
  (umask 077; printf 'storePassword=%s\nkeyAlias=kinetic-local\n' "$KN_STORE_PASS" > "$PROPS")
  unset KN_STORE_PASS
  echo "Created local keystore $JKS (keep it: updates must be signed with the same key)."
fi
GRADLE_FILE="$ANDROID_DIR/app/build.gradle"
if ! grep -q 'knLocalRelease' "$GRADLE_FILE"; then
  cat >> "$GRADLE_FILE" <<EOF

// Added by scripts/build-android-apk.sh: sign release builds with the local, git-ignored keystore.
def knKeyProps = new Properties()
file('$PROPS').withInputStream { knKeyProps.load(it) }
android.signingConfigs {
    knLocalRelease {
        storeFile file('$JKS')
        storePassword knKeyProps['storePassword']
        keyAlias knKeyProps['keyAlias']
        keyPassword knKeyProps['storePassword']
    }
}
android.buildTypes.release.signingConfig = android.signingConfigs.knLocalRelease
EOF
fi

# ── Gradle ─────────────────────────────────────────────────────────────────────────────────
gradle_args=(assembleRelease --no-daemon)
abi_label='all ABIs (universal)'
if [ "$ABI" != all ]; then
  gradle_args+=("-PreactNativeArchitectures=$ABI")
  abi_label="$ABI only"
fi
step "Running gradlew assembleRelease for $abi_label (first run downloads Gradle, the NDK and dependencies)"
(cd "$ANDROID_DIR" && chmod +x ./gradlew && ./gradlew "${gradle_args[@]}")

BUILT="$ANDROID_DIR/app/build/outputs/apk/release/app-release.apk"
[ -f "$BUILT" ] || fail "Gradle finished but $BUILT is missing."
mkdir -p "$DIST"
APK="$DIST/kinetic-writer.apk"
cp -f "$BUILT" "$APK"
size="$(du -h --apparent-size "$APK" | cut -f1)"
step "APK ready: $APK ($size, release, $abi_label)"

# ── Install (optional) ─────────────────────────────────────────────────────────────────────
if ! command -v adb > /dev/null 2>&1; then
  echo 'adb not found; copy the APK to the phone to install it.'
  exit 0
fi
mapfile -t devices < <(adb devices | tail -n +2 | awk '$2 == "device" { print $1 }')
if [ "$INSTALL" -eq 1 ] || [ "${#devices[@]}" -eq 1 ]; then
  if [ "${#devices[@]}" -eq 0 ]; then echo 'No adb device attached (enable USB debugging and retry with --install).'; exit 0; fi
  if [ "${#devices[@]}" -gt 1 ]; then fail 'More than one adb device attached; set ANDROID_SERIAL to choose one.'; fi
  step "Installing on ${devices[0]}"
  adb install -r "$APK"
  echo 'Installed. Open "Kinetic Writer" on the phone.'
fi
