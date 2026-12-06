// OVERHAUL-03 D1: the WebViewAssetLoader plugin adds only the pure-Kotlin androidx.webkit AAR
// and a locked-down native reader view (https appassets origin, no file/content access).
import { createRequire } from 'node:module';
import { describe, expect, it } from 'vitest';

const require = createRequire(import.meta.url);
const plugin = require('../../plugins/android-webview-assets.js') as {
  WEBKIT: string;
  managerKt: (pkg: string) => string;
  packageKt: (pkg: string) => string;
  normalizeReaderPath: (path: string) => string;
  GUARD: string;
};

describe('android-webview-assets plugin', () => {
  const kt = plugin.managerKt('dev.kinetic.writer');

  it('pins androidx.webkit 1.12.1 (Java/Kotlin AAR, no native libs)', () => {
    expect(plugin.WEBKIT).toBe(
      'implementation("androidx.webkit:webkit:1.12.1") // kn-webview-assets',
    );
  });

  it('serves assets/reader/ from the appassets https origin', () => {
    expect(kt).toContain('setDomain(DOMAIN)');
    expect(kt).toContain('const val DOMAIN = "appassets.androidplatform.net"');
    expect(kt).toContain(
      // Gate 4: the handler gets the suffix after /reader/, so it must re-prefix reader/.
      'addPathHandler("/reader/") { path -> assets.handle("reader/" + path) }',
    );
    expect(kt).toContain('val url = normalize(request.url)');
    expect(kt).toContain('loader.shouldInterceptRequest(url)');
  });

  it('locks the WebView down and quotes every message it evaluates', () => {
    expect(kt).toContain('allowFileAccess = false');
    expect(kt).toContain('allowContentAccess = false');
    expect(kt).toContain('JSONObject.quote(json)');
    expect(kt).toContain('request.url.host != DOMAIN');
    expect(kt).not.toMatch(/uses-permission|System\.loadLibrary/);
  });

  it('OVERHAUL-08A: blocks every non-appassets request with an empty offline 403', () => {
    expect(kt).toContain('import java.io.ByteArrayInputStream');
    expect(kt).toMatch(
      /if \(request\.url\.host != DOMAIN\)\s*return WebResourceResponse\("text\/plain", "utf-8", 403, "Forbidden", emptyMap\(\), ByteArrayInputStream\(ByteArray\(0\)\)\)/,
    );
    expect(kt).not.toContain('if (request.url.host != DOMAIN) return null');
  });

  it('survives renderer death, reports load errors and fixes module MIME types', () => {
    expect(kt).toMatch(/onRenderProcessGone[\s\S]*?return true/);
    expect(kt).toContain('kn-native-load-error');
    expect(kt).toContain('"js" to "text/javascript"');
    expect(kt).toContain('"wasm" to "application/wasm"');
  });

  it('bridges reader console errors to logcat and capped JS telemetry (07B)', () => {
    expect(kt).toContain('Log.e(NAME, "console error: "');
    expect(kt).toContain('Log.w(NAME, "console warn: "');
    expect(kt).toMatch(/forwarded < MAX_FORWARDED[\s\S]*?kn-native-console-error/);
    expect(kt).toContain('m.sourceId()');
  });

  it('accepts string and integer postMessage commands and destroys the view on drop', () => {
    expect(kt).toContain('mutableMapOf("postMessage" to POST_MESSAGE)');
    expect(kt).toContain('override fun receiveCommand(view: WebView, commandId: Int');
    expect(kt).toMatch(/onDropViewInstance[\s\S]*?view\.destroy\(\)/);
  });

  it('registers one view manager under the package name', () => {
    const pkg = plugin.packageKt('dev.kinetic.writer');
    expect(pkg).toMatch(/^package dev\.kinetic\.writer/);
    expect(pkg).toContain('listOf(KnReaderWebViewManager())');
  });

  it('OVERHAUL-07A: normalizes query, fragment, trailing slash and stray root paths', () => {
    const n = plugin.normalizeReaderPath;
    expect(n('/reader/index.html?preview=1')).toBe('/reader/index.html');
    expect(n('/reader/index.html#top')).toBe('/reader/index.html');
    expect(n('/reader/')).toBe('/reader/index.html');
    expect(n('/reader')).toBe('/reader/index.html');
    expect(n('/')).toBe('/reader/index.html');
    expect(n('/assets/main-abc.js')).toBe('/reader/assets/main-abc.js');
    expect(n('//reader//assets/lazy/x.js')).toBe('/reader/assets/lazy/x.js');
    expect(n('/reader/assets/lazy/x.js')).toBe('/reader/assets/lazy/x.js');
    // The Kotlin twin applies the same four steps before WebViewAssetLoader sees the URI.
    expect(kt).toContain('.clearQuery().fragment(null).build()');
    expect(kt).toContain('if (p == "/reader") p = ROOT');
    expect(kt).toContain('if (p.endsWith("/")) p += "index.html"');
  });

  it('OVERHAUL-07A: logs every asset miss and forwards the missing path to JS', () => {
    expect(kt).toContain('res == null || res.data == null || res.statusCode >= 400');
    expect(kt).toContain('"404 asset miss: raw="');
    expect(kt).toContain('"HTTP " + res.statusCode + " assets" + normalize(request.url).path');
  });

  it('OVERHAUL-07A: release builds verify assets/reader before preBuild', () => {
    const g = plugin.GUARD;
    expect(g).toContain('tasks.register("verifyKnReaderAssets")');
    expect(g).toContain('file("src/main/assets/reader")');
    expect(g).toContain('index.length() < 200');
    expect(g).toContain('refs.any { it.endsWith(".js") }');
    expect(g).toContain('Stale reader assets');
    expect(g).toContain('tasks.matching { it.name ==~ /pre\\w*ReleaseBuild/ }');
  });
});
