// @vitest-environment happy-dom
// OVERHAUL-07B: multi-view cards, new doc types, dial gauge, seals, audio strips, contained sepia, cipher frame.
import type { BlueprintProps, BlueprintRecord, EngineTier, GimmickEngine } from '@kn/core/gimmicks';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { STARTER_BLUEPRINT_LIST } from './blueprints/index.ts';
import { artifactDocEngine } from './artifact-doc/index.ts';
import { audioBedEngine } from './audio-bed/index.ts';
import { audioStingerEngine } from './audio-stinger/index.ts';
import { frameHudEngine } from './frame-hud/index.ts';
import { screenFxEngine } from './screen-fx/index.ts';
import { createTestContext, type TestContext } from './shared/test-context.ts';
import { tactileRevealEngine } from './tactile-reveal/index.ts';
import { telemetryMeterEngine } from './telemetry-meter/index.ts';
import { textAlchemyEngine } from './text-alchemy/index.ts';

let t: TestContext | null = null;
afterEach(() => {
  t?.dispose();
  t = null;
  document.body.replaceChildren();
});

function mount(
  engine: GimmickEngine,
  extra: BlueprintProps,
  tier: EngineTier = 'high',
  bpId?: string,
): HTMLElement {
  t = createTestContext(tier);
  const host = document.createElement('div');
  document.body.append(host);
  const bp = STARTER_BLUEPRINT_LIST.find((b) => (bpId ? b.id === bpId : b.engine === engine.id))!;
  engine.mount(host, bp, { ...bp.defaultProps, ...extra }, t.ctx);
  return host.firstElementChild as HTMLElement;
}

/** Makes the card's height change on every read so glideHeight really animates. */
function gliding(root: HTMLElement): ReturnType<typeof vi.fn> {
  let h = 100;
  root.getBoundingClientRect = () => ({ height: (h += 40) }) as DOMRect;
  const animate = vi.fn(() => ({ cancel: vi.fn() }) as unknown as Animation);
  root.animate = animate as unknown as HTMLElement['animate'];
  return animate;
}

const VIEWS: BlueprintRecord[] = [
  { label: 'Stats', lines: 'HP 10\nMP 4', badge: 'LV 1' },
  { label: 'Gear', lines: 'Sword\nShield' },
];
const text = (n: Element | null): string => n?.textContent ?? '';

describe('frame-hud multi-view', () => {
  it('tabs swap lines and glide on high, not on reduced', () => {
    const root = mount(frameHudEngine, { views: VIEWS }, 'high', 'system-notification');
    const animate = gliding(root);
    const tabs = [...root.querySelectorAll<HTMLElement>('[role=tab]')];
    expect(root.querySelector('[role=tablist]')).not.toBeNull();
    expect(tabs).toHaveLength(2);
    expect(tabs[0]!.getAttribute('aria-selected')).toBe('true');
    expect(text(root.querySelector('.kn-e-frame-hud__lines'))).toContain('HP 10');
    tabs[1]!.click();
    expect(tabs[1]!.getAttribute('aria-selected')).toBe('true');
    expect(text(root.querySelector('.kn-e-frame-hud__lines'))).toContain('Sword');
    expect(animate).toHaveBeenCalled();
    tabs[1]!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    expect(tabs[0]!.getAttribute('aria-selected')).toBe('true');
    document.body.replaceChildren();
    const calm = mount(frameHudEngine, { views: VIEWS }, 'reduced', 'system-notification');
    const none = gliding(calm);
    calm.querySelectorAll<HTMLElement>('[role=tab]')[1]!.click();
    expect(text(calm.querySelector('.kn-e-frame-hud__lines'))).toContain('Sword');
    expect(none).not.toHaveBeenCalled();
  });

  it('actions reveal authored text; absent props keep the plain card', () => {
    const root = mount(
      frameHudEngine,
      { actions: [{ label: 'Inspect door', reveal: 'Scratched lock.' }] },
      'lite',
      'system-notification',
    );
    const btn = root.querySelector<HTMLButtonElement>('.kn-e-frame-hud__action')!;
    expect(btn.getAttribute('aria-expanded')).toBe('false');
    btn.click();
    expect(btn.getAttribute('aria-expanded')).toBe('true');
    expect(root.querySelector<HTMLElement>('.kn-e-frame-hud__reveal')!.hidden).toBe(false);
    const plain = mount(frameHudEngine, {}, 'high', 'system-notification');
    expect(plain.querySelector('[role=tablist]')).toBeNull();
    expect(plain.querySelector('.kn-e-frame-hud__actions')).toBeNull();
  });
});

describe('artifact-doc 07B', () => {
  it('pages: Next / Previous and Page n of N', () => {
    const pages: BlueprintRecord[] = [
      { body: 'one' },
      { heading: 'Two', body: 'two' },
      { body: 'three' },
    ];
    const root = mount(artifactDocEngine, { pages }, 'lite', 'police-dossier');
    const [prev, next] = [...root.querySelectorAll<HTMLButtonElement>('.kn-e-artifact-doc__pgbtn')];
    const pageno = root.querySelector('.kn-e-artifact-doc__pageno')!;
    expect(text(pageno)).toBe('Page 1 of 3');
    expect(prev!.disabled).toBe(true);
    next!.click();
    expect(text(pageno)).toBe('Page 2 of 3');
    expect(text(root.querySelector('.kn-e-artifact-doc__paras'))).toContain('Two');
    prev!.click();
    expect(text(pageno)).toBe('Page 1 of 3');
  });

  it('manifest-ledger renders ruled rows split into columns', () => {
    const root = mount(
      artifactDocEngine,
      { docType: 'manifest-ledger', body: ['Crates | 14', 'Rum\t3', 'Loose line'], lines: [] },
      'high',
      'police-dossier',
    );
    const rows = root.querySelectorAll('.kn-e-artifact-doc__lrow');
    expect(rows).toHaveLength(3);
    expect(rows[0]!.querySelectorAll('.kn-e-artifact-doc__lcell')).toHaveLength(2);
    expect(rows[1]!.querySelectorAll('.kn-e-artifact-doc__lcell')).toHaveLength(2);
    expect(text(rows[0]!.querySelector('.kn-e-artifact-doc__lnum'))).toBe('14');
    expect(rows[2]!.querySelector('.kn-e-artifact-doc__lnum')).toBeNull();
  });

  it('program-folio renders centred items', () => {
    const root = mount(
      artifactDocEngine,
      { docType: 'program-folio', body: ['Overture', 'Act One'] },
      'reduced',
      'police-dossier',
    );
    expect(root.classList.contains('kn-e-artifact-doc--program-folio')).toBe(true);
    expect(root.querySelectorAll('.kn-e-artifact-doc__fitem')).toHaveLength(2);
  });
});

describe('telemetry-meter dial', () => {
  const dialProps = { style: 'dial', value: 80, max: 100, threshold: 60 };
  it('renders an SVG dial with a needle and a threshold tick', () => {
    const root = mount(telemetryMeterEngine, dialProps, 'reduced');
    expect(root.querySelector('svg.kn-e-telemetry-meter__dial')).not.toBeNull();
    const needle = root.querySelector<SVGElement>('.kn-e-telemetry-meter__dial-needle')!;
    expect(needle.style.transform).toBe('rotate(54.0deg)');
    expect(root.querySelector('.kn-e-telemetry-meter__dial-warn')).not.toBeNull();
  });
  it('custom labels, defaults preserved', () => {
    const custom = mount(telemetryMeterEngine, {
      ...dialProps,
      statusLabel: 'Overpressure',
      steadyLabel: 'Nominal',
    });
    expect(text(custom.querySelector('.kn-e-telemetry-meter__badge'))).toBe('Overpressure');
    const calm = mount(telemetryMeterEngine, { ...dialProps, value: 10, steadyLabel: 'Nominal' });
    expect(text(calm.querySelector('.kn-e-telemetry-meter__badge'))).toBe('Nominal');
    const def = mount(telemetryMeterEngine, dialProps);
    expect(text(def.querySelector('.kn-e-telemetry-meter__badge'))).toBe('UNSTABLE');
    const def2 = mount(telemetryMeterEngine, { ...dialProps, value: 10 });
    expect(text(def2.querySelector('.kn-e-telemetry-meter__badge'))).toBe('STEADY');
  });
});

describe('tactile-reveal seals', () => {
  it('each seal draws a distinct SVG; wax stays default', () => {
    const html = (seal?: string): string => {
      const root = mount(tactileRevealEngine, { mechanism: 'wax-seal', ...(seal ? { seal } : {}) });
      const out = root.querySelector('.kn-e-tactile-reveal__stage')!.innerHTML;
      document.body.replaceChildren();
      return out.replace(/kn-tr-[a-z]+-\d+/g, 'ID');
    };
    const all = ['wax', 'manila-string', 'pressed-vellum', 'linen-flap'].map(html);
    expect(new Set(all).size).toBe(4);
    expect(html()).toBe(all[0]);
    expect(all[3]).toContain('pattern');
  });
  it('breaking the seal glides the card on high', () => {
    const root = mount(tactileRevealEngine, { mechanism: 'wax-seal', seal: 'linen-flap' });
    const animate = gliding(root);
    root.querySelector<HTMLButtonElement>('.kn-e-tactile-reveal__btn')!.click();
    expect(root.classList.contains('is-open')).toBe(true);
    expect(animate).toHaveBeenCalled();
  });
});

describe('audio strips', () => {
  const bed = (scene: string): string =>
    mount(audioBedEngine, { scene }, 'high')
      .querySelector('.kn-e-audio-bed__strip')!
      .getAttribute('data-strip')!;
  it('waveform vs tape-deck by scene', () => {
    expect(['rain-tin', 'ocean-surf', 'forest-wind', 'starship-bridge'].map(bed)).toEqual(
      Array(4).fill('waveform'),
    );
    expect(['vinyl-crackle', 'barroom-hum'].map(bed)).toEqual(Array(2).fill('tape-deck'));
    expect(
      mount(audioBedEngine, { scene: 'vinyl-crackle' }).querySelectorAll('.kn-e-audio-bed__reel'),
    ).toHaveLength(2);
  });
  it('stingers carry a per-foley glyph', () => {
    const g = (foley: string): string =>
      mount(audioStingerEngine, { foley }).querySelector('.kn-e-audio-stinger__glyph')!.innerHTML;
    const set = new Set(
      [
        'unsheathe',
        'thunder',
        'level-chord',
        'revolver-click',
        'typewriter-bell',
        'heartbeat',
        'radio-static',
      ].map(g),
    );
    expect(set.size).toBe(7);
  });
});

describe('screen-fx sepia containment', () => {
  it('overlay lives inside the stage, never on body', () => {
    const root = mount(screenFxEngine, { effect: 'sepia-flash' });
    void t!.ctx; // keep context alive
    root.querySelector<HTMLButtonElement>('.kn-e-screen-fx__replay')!.click();
    const ov = root.querySelector('.kn-e-screen-fx__ov');
    expect(ov).not.toBeNull();
    expect(ov!.getAttribute('data-scope')).toBe('stage');
    expect(document.body.querySelectorAll(':scope > .kn-e-screen-fx__ov')).toHaveLength(0);
    expect(document.head.querySelector('style[data-kn-engine="screen-fx"]')!.textContent).toContain(
      'clip-path:inset(0)',
    );
  });
  it('other effects still use the fixed screen overlay', () => {
    const root = mount(screenFxEngine, { effect: 'blood-pulse' });
    root.querySelector<HTMLButtonElement>('.kn-e-screen-fx__replay')!.click();
    expect(document.body.querySelector(':scope > .kn-e-screen-fx__ov')).not.toBeNull();
  });
});

describe('text-alchemy cipher', () => {
  it('has an etched frame and only safe glyphs', () => {
    const root = mount(textAlchemyEngine, {
      mode: 'cipher',
      alteredText: 'Meet at the quay at nine.',
    });
    const runes = root.querySelector('svg.kn-e-text-alchemy__runes')!;
    expect(runes.querySelectorAll('line').length).toBeGreaterThan(9);
    expect(text(runes)).toBe('');
    for (const ch of text(root.querySelector('.kn-e-text-alchemy__text'))) {
      expect(ch.codePointAt(0)!).toBeLessThan(0x250);
    }
    expect(
      document.head.querySelector('style[data-kn-engine="text-alchemy"]')!.textContent,
    ).toContain('.kn-e-text-alchemy--cipher{');
  });
});
