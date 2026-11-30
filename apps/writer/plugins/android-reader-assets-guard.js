// OVERHAUL-07A (chained from android-webview-assets.js): release builds fail fast when the offline
// reader is missing from android/app/src/main/assets/reader/. Root cause of the handset
// `HTTP 404`: `expo prebuild --clean` wipes android/ (assets/reader/ included) and
// `pnpm android:apk` never re-ran `build:preview-assets`, so the APK shipped zero reader files and
// WebViewAssetLoader's AssetsPathHandler answered index.html with a null-data (404) response.
//
// `verifyKnReaderAssets` runs before every pre<Variant>ReleaseBuild and checks: index.html exists
// and is non-trivial, it references at least one JS chunk, every chunk it references exists, and it
// matches apps/reader/dist/index.html when that build exists (stale copy). Debug builds stay
// unblocked so Metro dev loops never depend on a reader build.
// OVERHAUL-07B: lazy chunks (bespoke-3d, three, cannon-es) are import()ed at runtime and never
// appear in index.html, so EVERY .js under apps/reader/dist/assets/ must also be present with the
// same size, or the 3D dice silently fail on the handset.
const { withAppBuildGradle } = require('expo/config-plugins');

const GUARD_MARK = '// kn-reader-assets-guard';

const GUARD = String.raw`
${GUARD_MARK} (OVERHAUL-07A): a release build without the offline reader 404s in Live Preview.
def knReaderDir = file("src/main/assets/reader")
def knReaderDist = file("../../../reader/dist/index.html")
def knReaderDistAssets = file("../../../reader/dist/assets")
def knVerifyReaderAssets = tasks.register("verifyKnReaderAssets") {
    group = "verification"
    description = "Fails release builds whose assets/reader/ is missing, incomplete or stale."
    doLast {
        def index = new File(knReaderDir, "index.html")
        def hint = "Run 'pnpm build:preview-assets' (or 'pnpm android:prebuild') before building Android."
        if (!index.isFile() || index.length() < 200) {
            throw new GradleException("Missing built-in reader assets at " + index + ". " + hint)
        }
        def html = index.getText("UTF-8")
        def refs = (html =~ /(?:src|href)="\.?\/?(assets\/[^"?#]+\.(?:js|css))"/).collect { it[1] }
        if (!refs.any { it.endsWith(".js") }) {
            throw new GradleException("reader/index.html references no JS chunk. " + hint)
        }
        def missing = refs.findAll { !new File(knReaderDir, it).isFile() }
        if (missing) {
            throw new GradleException("Missing reader chunks in " + knReaderDir + ": " + missing.join(", ") + ". " + hint)
        }
        if (knReaderDist.isFile() && knReaderDist.getText("UTF-8") != html) {
            throw new GradleException("Stale reader assets: " + index + " differs from apps/reader/dist/index.html. " + hint)
        }
        def lazyCount = 0
        if (knReaderDistAssets.isDirectory()) {
            def base = knReaderDistAssets.toPath()
            def absent = []
            knReaderDistAssets.eachFileRecurse(groovy.io.FileType.FILES) { f ->
                // build-preview-assets.mjs never ships the standalone sandbox route (SKIP list).
                if (!f.name.endsWith(".js") || (f.parentFile == knReaderDistAssets && f.name.startsWith("sandbox-"))) return
                lazyCount++
                def rel = base.relativize(f.toPath()).toString().replace('\\', '/')
                def copy = new File(knReaderDir, "assets/" + rel)
                if (!copy.isFile() || copy.length() != f.length()) absent << rel
            }
            if (absent) {
                throw new GradleException("Missing or stale lazy reader chunks in " + knReaderDir + "/assets: " + absent.join(", ") + ". " + hint)
            }
        }
        logger.lifecycle("verifyKnReaderAssets: OK (" + refs.size() + " referenced, " + lazyCount + " total JS chunks present)")
    }
}
tasks.matching { it.name ==~ /pre\w*ReleaseBuild/ }.configureEach { dependsOn(knVerifyReaderAssets) }
`;

function withReaderAssetsGuard(config) {
  return withAppBuildGradle(config, (cfg) => {
    if (!cfg.modResults.contents.includes(GUARD_MARK)) cfg.modResults.contents += GUARD;
    return cfg;
  });
}

module.exports = withReaderAssetsGuard;
module.exports.GUARD = GUARD;
module.exports.GUARD_MARK = GUARD_MARK;
