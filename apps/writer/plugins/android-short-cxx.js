// Local Expo config plugin (OVERHAUL-07B), chained from with-android-release.js: the Windows
// MAX_PATH CMake workaround ("knShortCxx v4") that used to live only in scripts/build-android-apk.ps1,
// so `pnpm android:prebuild && gradlew` works on Windows too, not just `pnpm android:apk`.
// pnpm keeps native modules under node_modules\.pnpm\<name>@<hash>\..., so each module's default
// CMake dir (android\.cxx) passes 260 chars and ninja loops on "build.ninja still dirty". On
// Windows only, every module's CMake build is staged under %SystemDrive%\knx\<module>, and
// CMAKE_OBJECT_PATH_MAX=250 makes CMake hash object paths that would grow past it. macOS / Linux
// builds are untouched. The block keeps the `knShortCxx v4` marker, so the PS1 fallback skips it.
const { withProjectBuildGradle } = require('expo/config-plugins');

const MARK = 'knShortCxx v4';
const ANCHOR = 'apply plugin: "expo-root-project"';

const BLOCK = String.raw`// Added by apps/writer/plugins/android-short-cxx.js (knShortCxx v4): keep CMake paths under
// Windows MAX_PATH (short staging dirs + hashed object paths). No-op on macOS / Linux.
if (System.getProperty("os.name").toLowerCase().contains("windows")) {
    def knCxxRoot = (System.getenv("SystemDrive") ?: "C:") + "/knx"
    subprojects { sub ->
        ['com.android.library', 'com.android.application'].each { id ->
            sub.plugins.withId(id) {
                try {
                    sub.android.externalNativeBuild.cmake.buildStagingDirectory = new File(knCxxRoot + '/' + sub.name)
                    sub.android.defaultConfig.externalNativeBuild.cmake.arguments('-DCMAKE_OBJECT_PATH_MAX=250')
                } catch (Exception e) {
                    logger.warn("knShortCxx: kept default CMake dir for ${'$'}{sub.name}: ${'$'}{e.message}")
                }
            }
        }
    }
}

`;

/** Inserts BLOCK once, before `expo-root-project` (which evaluates some modules on apply). */
function applyShortCxx(contents) {
  if (contents.includes(MARK)) return contents;
  if (!contents.includes(ANCHOR))
    throw new Error(`android-short-cxx: no ${ANCHOR} in build.gradle`);
  return contents.replace(ANCHOR, BLOCK + ANCHOR);
}

module.exports = function withShortCxx(config) {
  return withProjectBuildGradle(config, (cfg) => {
    if (cfg.modResults.language !== 'groovy')
      throw new Error('android-short-cxx: Groovy root build.gradle expected');
    cfg.modResults.contents = applyShortCxx(cfg.modResults.contents);
    return cfg;
  });
};
module.exports.applyShortCxx = applyShortCxx;
module.exports.BLOCK = BLOCK;
module.exports.MARK = MARK;
