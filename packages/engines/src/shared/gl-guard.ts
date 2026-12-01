// OVERHAUL-07B handset guard for the bespoke-3d WebGL stage.
// Android WebView draws through the HOST app's RenderThread (a GL draw functor). When WebGL is
// backed by a software or emulated GL stack, three.js's synchronous shader compile (PMREM env map
// + dice materials) blocks that RenderThread, and with it the Writer's UI thread, into an ANR that
// never recovers (proven on kn_api36_16k: main -> DrawFrameTask -> WebViewFunctor::drawGl ->
// glCreateProgram). Desktop Chrome / headless Chromium compile in a separate GPU process, so the
// guard only applies inside an Android WebView, where such a GPU falls back to the settled 2D plaque.

/** Renderer strings of software / emulated GL stacks that cannot carry three.js inside a WebView. */
export const SOFTWARE_GL = /swiftshader|llvmpipe|softpipe|software rasterizer|android emulator/i;

/** Android WebView user agents carry the `; wv)` token (Chrome Custom Tabs / Chrome do not). */
export function inAndroidWebView(ua: string): boolean {
  return /Android/.test(ua) && /;\s*wv\)/.test(ua);
}

/** The unmasked GL renderer string when the browser exposes it, else the masked one. */
export function glRendererName(gl: WebGLRenderingContext | WebGL2RenderingContext): string {
  const ext = gl.getExtension('WEBGL_debug_renderer_info');
  const name: unknown = gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER);
  return typeof name === 'string' ? name : '';
}

/**
 * Creates the stage's WebGL2 (or WebGL1 fallback) context, or throws (callers fall back to the
 * lite / settled tier) when, inside an Android WebView, the GPU is software-backed or flagged with
 * a major performance caveat. Outside a WebView it only throws when WebGL is missing altogether.
 */
export function createStageContext(
  canvas: HTMLCanvasElement,
  ua: string = typeof navigator === 'undefined' ? '' : navigator.userAgent,
): WebGLRenderingContext | WebGL2RenderingContext {
  const strict = inAndroidWebView(ua);
  // Android WebView (especially Adreno 6xx) can render blank frames when MSAA + alpha or
  // non-preserved drawing buffers collide with WebViewFunctor::drawGl compositing.
  const attrs: WebGLContextAttributes = {
    alpha: true,
    antialias: !strict,
    preserveDrawingBuffer: strict,
    failIfMajorPerformanceCaveat: strict,
  };
  const gl = canvas.getContext('webgl2', attrs) ?? canvas.getContext('webgl', attrs);
  if (!gl)
    throw new Error(
      strict ? '[stage] no hardware WebGL2/WebGL in this WebView' : '[stage] no WebGL2/WebGL',
    );
  if (strict) {
    const name = glRendererName(gl);
    if (SOFTWARE_GL.test(name)) {
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      throw new Error(`[stage] software GL in an Android WebView (${name}); using the 2D plaque`);
    }
  }
  return gl;
}
