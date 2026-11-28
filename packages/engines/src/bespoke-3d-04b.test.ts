// @vitest-environment happy-dom
// OVERHAUL-04B bespoke-3d craft: felt / brass Archetype D plaques, SVG vector die faces, the
// instant lite fallback when the WebGL stage is lost before frame 1, and the grounded 2.5D
// heirloom-coin / desk-compass spectacles (static at once in Calm Mode).
import { renderBlueprintExport, resolveBlueprintProps } from '@kn/core/gimmicks';
import { validateBlueprint } from '@kn/core/gimmicks/validate';
import { afterEach, describe, expect, it, vi } from 'vitest';
import engine from './bespoke-3d/index.ts';
import { headingLabel } from './bespoke-3d/canvas25d.ts';
import { dieSvg } from './bespoke-3d/plaque.ts';
import { BATCH_D } from './blueprints/batch-d.ts';
import { GROUNDED_3D } from './blueprints/batch-d-grounded.ts';
import { createTestContext, type TestContext } from './shared/test-context.ts';

vi.mock('./shared/webgl-stage.ts', () => ({
  acquireStage: () => ({
    lost: true,
    release: vi.fn(),
    render: vi.fn(),
    bounds: () => ({ halfWidth: 5, halfHeight: 8 }),
  }),
}));

const live: TestContext[] = [];
afterEach(() => {
  for (const t of live.splice(0)) t.dispose();
  document.body.replaceChildren();
  vi.restoreAllMocks();
});
const ALL = [...BATCH_D, ...GROUNDED_3D];
function mount(id: string, tier: 'high' | 'lite' | 'reduced', over = {}, calm = false) {
  const t = createTestContext(tier, 'heirloom-chronicle', calm);
  live.push(t);
  const host = document.createElement('div');
  document.body.append(host);
  const b = ALL.find((x) => x.id === id)!;
  const inst = engine.mount(host, b, { ...b.defaultProps, ...over }, t.ctx);
  const root = host.firstElementChild as HTMLElement;
  const result = (): string => root.querySelector('.kn-e-bespoke-3d__result')?.textContent ?? '';
  return { t, inst, root, result };
}
const flush = async (t: TestContext, ms: number): Promise<void> => {
  for (let i = 0; i < 8; i++) {
    await new Promise((r) => setTimeout(r, 0));
    t.advance(ms / 8);
  }
};

describe('bespoke-3d physical plaques', () => {
  it('dice sit on a felt plaque, the lighter on brass, with no ornament brackets', () => {
    const d = mount('dice-throw-3d', 'reduced').root;
    expect(d.dataset.plaque).toBe('felt');
    expect(d.classList.contains('kn-arch-stage')).toBe(true);
    expect(d.querySelector('.kn-e-orn')).toBeNull();
    // Settled vector faces on the plaque: two dice, ace pips in lacquer red.
    const faces = d.querySelectorAll('.kn-e-bespoke-3d__faces svg');
    expect(faces).toHaveLength(2);
    expect(faces[0]!.querySelector('circle')?.getAttribute('fill')).toBe('#c42b2b');
    const z = mount('brass-lighter-3d', 'reduced').root;
    expect(z.dataset.plaque).toBe('brass');
    expect(z.querySelector('.kn-e-bespoke-3d__flame')).not.toBeNull();
  });

  it('vector die faces draw 1-6 pips', () => {
    for (let v = 1; v <= 6; v++)
      expect(dieSvg(v, 'ivory').querySelectorAll('circle')).toHaveLength(v);
  });

  it('WebGL lost before frame 1: the lite tumble starts at once with the scripted faces', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const { t, inst, root, result } = mount('dice-throw-3d', 'high', { values: ['6', '5'] });
    const p = inst.trigger();
    for (let i = 0; i < 400 && root.querySelectorAll('.kn-e-bespoke-3d__die').length === 0; i++)
      await new Promise((r) => setTimeout(r, 20)); // real time only: the fake clock never advances, so no blank hold
    expect(root.querySelectorAll('.kn-e-bespoke-3d__die')).toHaveLength(2);
    await flush(t, 1500); // 550 ms / tempo 0.75
    await p;
    expect(result()).toContain('[6, 5]');
    inst.destroy();
    expect(t.pending()).toBe(0);
  }, 30000);
});

describe('grounded 2.5D spectacles', () => {
  it('two valid preview blueprints with export templates', () => {
    for (const b of GROUNDED_3D) {
      expect(validateBlueprint(b).ok, b.id).toBe(true);
      for (const p of [b.defaultProps, b.sampleProps]) {
        const r = resolveBlueprintProps(b, p);
        expect(r.ok ? [] : r.errors, b.id).toEqual([]);
        expect(renderBlueprintExport(b, p, 'transcript').length).toBeGreaterThan(4);
      }
    }
  });

  it('Calm Mode settles the coin and compass statically at once', () => {
    const c = mount('heirloom-coin-toss', 'lite', {}, true);
    expect(c.root.dataset.state).toBe('done');
    expect(c.result()).toContain('Tails');
    expect(c.root.dataset.plaque).toBe('felt');
    const k = mount('brass-desk-compass', 'reduced');
    expect(k.result()).toContain('042° NE');
    expect(k.root.dataset.plaque).toBe('brass');
    expect(k.root.querySelector('canvas')).not.toBeNull();
  });

  it('lite plays the beat on ctx.raf and lands; destroy leaves nothing pending', async () => {
    const { t, inst, result } = mount('brass-desk-compass', 'lite', { heading: 270 });
    const p = inst.trigger();
    await flush(t, 3000);
    await p;
    expect(result()).toContain('270° W');
    inst.destroy();
    expect(t.pending()).toBe(0);
    expect(headingLabel(-10)).toBe('350° N');
  });
});
