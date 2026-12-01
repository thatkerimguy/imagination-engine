// OVERHAUL-07B: software GL inside an Android WebView must never reach three.js (ANR guard).
import { describe, expect, it, vi } from 'vitest';
import { createStageContext, inAndroidWebView, SOFTWARE_GL } from './gl-guard.ts';

const WEBVIEW =
  'Mozilla/5.0 (Linux; Android 16; sdk_gphone64_x86_64 Build/BP22; wv) AppleWebKit/537.36 Chrome/141.0 Mobile Safari/537.36';
const CHROME =
  'Mozilla/5.0 (Linux; Android 15; Pixel 8) AppleWebKit/537.36 Chrome/141.0 Mobile Safari/537.36';
const DESKTOP = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 HeadlessChrome/141.0';

function fakeCanvas(renderer: string | null) {
  const lose = vi.fn();
  const gl =
    renderer === null
      ? null
      : {
          RENDERER: 0x1f01,
          getExtension: (n: string) =>
            n === 'WEBGL_debug_renderer_info'
              ? { UNMASKED_RENDERER_WEBGL: 0x9246 }
              : n === 'WEBGL_lose_context'
                ? { loseContext: lose }
                : null,
          getParameter: () => renderer,
        };
  const getContext = vi.fn(() => gl);
  return { canvas: { getContext } as unknown as HTMLCanvasElement, getContext, lose };
}

describe('gl-guard', () => {
  it('recognises Android WebView only (not Chrome, not desktop / headless)', () => {
    expect(inAndroidWebView(WEBVIEW)).toBe(true);
    expect(inAndroidWebView(CHROME)).toBe(false);
    expect(inAndroidWebView(DESKTOP)).toBe(false);
  });

  it('flags software and emulated GL renderers', () => {
    for (const r of [
      'Android Emulator OpenGL ES Translator (Google SwiftShader)',
      'ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)), SwiftShader driver)',
      'llvmpipe (LLVM 15.0.7, 256 bits)',
    ])
      expect(SOFTWARE_GL.test(r), r).toBe(true);
    for (const r of ['Adreno (TM) 740', 'Mali-G715', 'PowerVR Rogue GE8320'])
      expect(SOFTWARE_GL.test(r), r).toBe(false);
  });

  it('refuses software GL inside a WebView and releases the probe context', () => {
    const f = fakeCanvas('Android Emulator OpenGL ES Translator (Google SwiftShader)');
    expect(() => createStageContext(f.canvas, WEBVIEW)).toThrow(/software GL/);
    expect(f.getContext).toHaveBeenCalledWith(
      'webgl2',
      expect.objectContaining({ failIfMajorPerformanceCaveat: true }),
    );
    expect(f.lose).toHaveBeenCalledOnce();
  });

  it('accepts a hardware GPU in a WebView and software GL outside one', () => {
    expect(createStageContext(fakeCanvas('Adreno (TM) 740').canvas, WEBVIEW)).toBeTruthy();
    const desk = fakeCanvas('ANGLE (SwiftShader Device)');
    expect(createStageContext(desk.canvas, DESKTOP)).toBeTruthy();
    expect(desk.getContext).toHaveBeenCalledWith(
      'webgl2',
      expect.objectContaining({ failIfMajorPerformanceCaveat: false }),
    );
  });

  it('falls back from webgl2 to webgl when hardware WebGL1 is available', () => {
    const lose = vi.fn();
    const gl1 = {
      RENDERER: 0x1f01,
      getExtension: (n: string) =>
        n === 'WEBGL_debug_renderer_info'
          ? { UNMASKED_RENDERER_WEBGL: 0x9246 }
          : n === 'WEBGL_lose_context'
            ? { loseContext: lose }
            : null,
      getParameter: () => 'Adreno (TM) 610',
    };
    const getContext = vi.fn((kind: string) => (kind === 'webgl' ? gl1 : null));
    const canvas = { getContext } as unknown as HTMLCanvasElement;
    expect(createStageContext(canvas, WEBVIEW)).toBe(gl1);
    expect(getContext).toHaveBeenNthCalledWith(
      1,
      'webgl2',
      expect.objectContaining({ failIfMajorPerformanceCaveat: true }),
    );
    expect(getContext).toHaveBeenNthCalledWith(
      2,
      'webgl',
      expect.objectContaining({ failIfMajorPerformanceCaveat: true }),
    );
  });

  it('throws when no WebGL2 or WebGL context is available (caller lands the 2D plaque)', () => {
    expect(() => createStageContext(fakeCanvas(null).canvas, WEBVIEW)).toThrow(
      /no hardware WebGL2/,
    );
    expect(() => createStageContext(fakeCanvas(null).canvas, DESKTOP)).toThrow(/no WebGL2/);
  });
});
