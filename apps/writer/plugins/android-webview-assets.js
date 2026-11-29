// OVERHAUL-03 (chained from with-android-release.js): offline split-chunk reader via
// androidx.webkit WebViewAssetLoader. `pnpm build:preview-assets` copies apps/reader/dist into
// android/app/src/main/assets/reader/, served at https://appassets.androidplatform.net/reader/
// (a real https origin: ES module chunks load lazily with no file:// CORS problems).
//
// Adds a lean native view `KnReaderWebView` (legacy ViewManager on the New Architecture interop):
// own android.webkit.WebView + WebViewAssetLoader, a `KnHostBridge.postMessage` JS interface that
// emits `onKnMessage`, and a `postMessage` command that calls `window.__knReceive(json)`.
// react-native-webview is never patched. androidx.webkit is a pure Java/Kotlin AAR: 0 `.so`,
// 0 permissions. OVERHAUL-04A: the active Android Live Preview transport (PreviewFrame.android.tsx,
// kill switch KN_ASSET_WEBVIEW_ENABLED); `reader-preview.html` remains the fallback.
const fs = require('fs');
const path = require('path');
const {
  withAppBuildGradle,
  withDangerousMod,
  withMainApplication,
} = require('expo/config-plugins');

const WEBKIT = 'implementation("androidx.webkit:webkit:1.12.1") // kn-webview-assets';

const { managerKt, normalizeReaderPath } = require('./android-webview-kotlin');
const withReaderAssetsGuard = require('./android-reader-assets-guard');

const packageKt = (pkg) => `package ${pkg}

import com.facebook.react.BaseReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.module.model.ReactModuleInfoProvider
import com.facebook.react.uimanager.ViewManager

// kn-webview-assets: registers the KnReaderWebView view manager (New Architecture interop).
class KnReaderWebViewPackage : BaseReactPackage() {
  override fun getModule(name: String, reactContext: ReactApplicationContext): NativeModule? = null

  override fun getReactModuleInfoProvider(): ReactModuleInfoProvider = ReactModuleInfoProvider { emptyMap() }

  override fun createViewManagers(reactContext: ReactApplicationContext): List<ViewManager<in Nothing, in Nothing>> =
    listOf(KnReaderWebViewManager())
}
`;

function withWebkitDependency(config) {
  return withAppBuildGradle(config, (cfg) => {
    const src = cfg.modResults.contents;
    if (!src.includes('kn-webview-assets')) {
      const anchor = /dependencies\s*\{/;
      if (!anchor.test(src))
        throw new Error('android-webview-assets: dependencies block not found');
      cfg.modResults.contents = src.replace(anchor, (m) => `${m}\n    ${WEBKIT}`);
    }
    return cfg;
  });
}

function withReaderPackage(config) {
  return withMainApplication(config, (cfg) => {
    const src = cfg.modResults.contents;
    if (!src.includes('KnReaderWebViewPackage()')) {
      const anchor = /PackageList\(this\)\.packages\.apply \{/;
      if (!anchor.test(src))
        throw new Error('android-webview-assets: getPackages anchor not found');
      cfg.modResults.contents = src.replace(
        anchor,
        (m) => `${m}\n          add(KnReaderWebViewPackage())`,
      );
    }
    return cfg;
  });
}

function withReaderSources(config) {
  return withDangerousMod(config, [
    'android',
    (cfg) => {
      const pkg = cfg.android && cfg.android.package;
      if (!pkg) throw new Error('android-webview-assets: expo.android.package is required');
      const dir = path.join(
        cfg.modRequest.platformProjectRoot,
        'app/src/main/java',
        ...pkg.split('.'),
      );
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, 'KnReaderWebViewManager.kt'), managerKt(pkg));
      fs.writeFileSync(path.join(dir, 'KnReaderWebViewPackage.kt'), packageKt(pkg));
      return cfg;
    },
  ]);
}

module.exports = function withAndroidWebviewAssets(config) {
  return withReaderAssetsGuard(withReaderSources(withReaderPackage(withWebkitDependency(config))));
};
module.exports.WEBKIT = WEBKIT;
module.exports.managerKt = managerKt;
module.exports.packageKt = packageKt;
module.exports.normalizeReaderPath = normalizeReaderPath;
module.exports.GUARD = withReaderAssetsGuard.GUARD;
