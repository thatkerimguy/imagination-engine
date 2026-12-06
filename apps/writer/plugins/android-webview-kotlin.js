// OVERHAUL-07A: Kotlin source of the KnReaderWebView view manager, split out of
// android-webview-assets.js. Every appassets request is normalized (query/fragment stripped,
// /reader and /reader/ -> /reader/index.html, stray root paths re-prefixed under /reader/) before
// WebViewAssetLoader sees it; a miss is logged with the exact asset path and that path is forwarded
// in the kn-native-load-error event so a 404 is diagnosable instead of a blind "HTTP 404".
// OVERHAUL-07B: WebChromeClient console bridge (Log.e / Log.w + kn-native-console-error).
// OVERHAUL-08A: non-appassets requests answer an empty HTTP 403 (no external network fetches).
const managerKt = (pkg) => `package ${pkg}

import android.annotation.SuppressLint
import android.net.Uri
import android.util.Log
import android.webkit.ConsoleMessage
import android.webkit.WebChromeClient
import android.webkit.JavascriptInterface
import android.webkit.RenderProcessGoneDetail
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.webkit.WebViewAssetLoader
import java.io.ByteArrayInputStream
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.ReadableArray
import com.facebook.react.bridge.WritableMap
import com.facebook.react.uimanager.SimpleViewManager
import com.facebook.react.uimanager.ThemedReactContext
import com.facebook.react.uimanager.UIManagerHelper
import com.facebook.react.uimanager.annotations.ReactProp
import com.facebook.react.uimanager.events.Event
import org.json.JSONObject

// kn-webview-assets: offline split reader served by WebViewAssetLoader (OVERHAUL-03).
class KnReaderMessageEvent(surfaceId: Int, viewTag: Int, private val data: String) :
  Event<KnReaderMessageEvent>(surfaceId, viewTag) {
  override fun getEventName(): String = EVENT
  override fun getEventData(): WritableMap = Arguments.createMap().apply { putString("data", data) }
  companion object { const val EVENT = "topKnMessage" }
}

class KnReaderWebViewManager : SimpleViewManager<WebView>() {
  override fun getName(): String = NAME

  @SuppressLint("SetJavaScriptEnabled")
  override fun createViewInstance(context: ThemedReactContext): WebView {
    val view = WebView(context)
    // Hardware layer + opaque theater ground: Color.TRANSPARENT breaks WebGL alpha compositing
    // on Adreno 6xx Android WebView; the reader HTML body paints its own opaque theme background.
    view.setLayerType(android.view.View.LAYER_TYPE_HARDWARE, null)
    view.setBackgroundColor(android.graphics.Color.rgb(0x11, 0x11, 0x11))
    val assets = WebViewAssetLoader.AssetsPathHandler(context)
    val loader = WebViewAssetLoader.Builder()
      .setDomain(DOMAIN)
      // The handler receives the path *after* /reader/; the files live under assets/reader/.
      .addPathHandler("/reader/") { path -> assets.handle("reader/" + path) }
      .build()
    view.settings.apply {
      javaScriptEnabled = true
      domStorageEnabled = true
      allowFileAccess = false
      allowContentAccess = false
      mediaPlaybackRequiresUserGesture = false
    }
    view.webViewClient = object : WebViewClient() {
      override fun shouldInterceptRequest(v: WebView, request: WebResourceRequest): WebResourceResponse? {
        // OVERHAUL-08A: offline only. Any non-appassets request gets an empty 403, never the network.
        if (request.url.host != DOMAIN)
          return WebResourceResponse("text/plain", "utf-8", 403, "Forbidden", emptyMap(), ByteArrayInputStream(ByteArray(0)))
        val url = normalize(request.url)
        val res = loader.shouldInterceptRequest(url)
        // AssetsPathHandler answers a missing asset with a null-data response (= HTTP 404).
        if (res == null || res.data == null || res.statusCode >= 400) {
          Log.e(NAME, "404 asset miss: raw=" + request.url + " asset=assets" + url.path)
          return res
        }
        // ES-module chunks must never be served as text/plain (strict MIME checking).
        mimeFor(url.path)?.let { res.mimeType = it }
        return res
      }

      override fun shouldOverrideUrlLoading(v: WebView, request: WebResourceRequest): Boolean =
        request.url.host != DOMAIN

      override fun onPageFinished(v: WebView, url: String) { Log.i(NAME, "loaded " + url) }

      override fun onReceivedError(v: WebView, request: WebResourceRequest, error: WebResourceError) {
        if (request.isForMainFrame) emit(context, v, native("kn-native-load-error", "description", error.description.toString()))
      }

      override fun onReceivedHttpError(v: WebView, request: WebResourceRequest, res: WebResourceResponse) {
        if (request.isForMainFrame) emit(context, v, native("kn-native-load-error", "description", "HTTP " + res.statusCode + " assets" + normalize(request.url).path))
      }

      // A dead renderer must never take the host app down: report it and let JS remount the view.
      override fun onRenderProcessGone(v: WebView, detail: RenderProcessGoneDetail): Boolean {
        emit(context, v, native("kn-native-render-gone", "didCrash", detail.didCrash()))
        return true
      }
    }
    // OVERHAUL-07B console bridge: reader errors -> Log.e, warnings -> Log.w (tag KnReaderWebView,
    // with source + line), info stays quiet. The first few errors per view are also forwarded to JS
    // telemetry so WebGL / lazy-chunk failures on real handsets are never silent.
    view.webChromeClient = object : WebChromeClient() {
      private var forwarded = 0
      override fun onConsoleMessage(m: ConsoleMessage): Boolean {
        val line = m.message() + " (" + m.sourceId() + ":" + m.lineNumber() + ")"
        when (m.messageLevel()) {
          ConsoleMessage.MessageLevel.ERROR -> {
            Log.e(NAME, "console error: " + line)
            if (forwarded < MAX_FORWARDED) {
              forwarded++
              emit(context, view, native("kn-native-console-error", "message", line.take(500)))
            }
          }
          ConsoleMessage.MessageLevel.WARNING -> Log.w(NAME, "console warn: " + line)
          else -> Unit
        }
        return true
      }
    }
    view.addJavascriptInterface(Bridge(context, view), "KnHostBridge")
    return view
  }

  private class Bridge(private val context: ThemedReactContext, private val view: WebView) {
    @JavascriptInterface
    fun postMessage(json: String) = emit(context, view, json)
  }

  @ReactProp(name = "sourcePath")
  fun setSourcePath(view: WebView, sourcePath: String?) {
    val target = "https://$DOMAIN/reader/" + (sourcePath ?: "index.html?preview=1")
    if (view.url != target) view.loadUrl(target)
  }

  // Fabric interop dispatches the string name; the legacy bridge may send the integer id.
  override fun getCommandsMap(): MutableMap<String, Int> = mutableMapOf("postMessage" to POST_MESSAGE)

  override fun receiveCommand(view: WebView, commandId: String, args: ReadableArray?) {
    if (commandId == "postMessage" || commandId == POST_MESSAGE.toString()) deliver(view, args)
  }

  @Deprecated("Legacy integer command path")
  override fun receiveCommand(view: WebView, commandId: Int, args: ReadableArray?) {
    if (commandId == POST_MESSAGE) deliver(view, args)
  }

  private fun deliver(view: WebView, args: ReadableArray?) {
    val json = args?.getString(0) ?: return
    view.evaluateJavascript("window.__knReceive && window.__knReceive(" + JSONObject.quote(json) + ")", null)
  }

  override fun getExportedCustomDirectEventTypeConstants(): MutableMap<String, Any> =
    mutableMapOf(KnReaderMessageEvent.EVENT to mapOf("registrationName" to "onKnMessage"))

  override fun onDropViewInstance(view: WebView) {
    super.onDropViewInstance(view)
    view.stopLoading()
    view.removeJavascriptInterface("KnHostBridge")
    view.destroy()
  }

  companion object {
    const val NAME = "KnReaderWebView"
    const val DOMAIN = "appassets.androidplatform.net"
    const val POST_MESSAGE = 1
    const val MAX_FORWARDED = 5
    const val ROOT = "/reader/"

    /** Mirrors normalizeReaderPath() in android-webview-kotlin.js (unit-tested there). */
    fun normalize(uri: Uri): Uri {
      var p = (uri.path ?: "/").replace(Regex("/{2,}"), "/")
      if (p == "/reader") p = ROOT
      if (!p.startsWith(ROOT)) p = "/reader" + (if (p.startsWith("/")) p else "/" + p)
      if (p.endsWith("/")) p += "index.html"
      return uri.buildUpon().path(p).clearQuery().fragment(null).build()
    }

    private val MIME = mapOf(
      "js" to "text/javascript", "mjs" to "text/javascript", "css" to "text/css",
      "html" to "text/html", "json" to "application/json", "wasm" to "application/wasm",
      "svg" to "image/svg+xml", "webmanifest" to "application/manifest+json",
    )

    fun mimeFor(path: String?): String? = MIME[path?.substringAfterLast('.', "")?.lowercase()]

    fun native(type: String, key: String, value: Any): String =
      JSONObject().put("type", type).put(key, value).toString()

    fun emit(context: ThemedReactContext, view: WebView, json: String) {
      view.post {
        UIManagerHelper.getEventDispatcher(context)
          ?.dispatchEvent(KnReaderMessageEvent(UIManagerHelper.getSurfaceId(view), view.id, json))
      }
    }
  }
}
`;

/** JS twin of the Kotlin normalize(): the asset path an appassets URL path resolves to. */
function normalizeReaderPath(rawPath) {
  let p = (rawPath || '/').split(/[?#]/)[0].replace(/\/{2,}/g, '/');
  if (p === '/reader') p = '/reader/';
  if (!p.startsWith('/reader/')) p = '/reader' + (p.startsWith('/') ? p : '/' + p);
  if (p.endsWith('/')) p += 'index.html';
  return p;
}

module.exports = { managerKt, normalizeReaderPath };
