// @vitest-environment happy-dom
// OVERHAUL-05A visual-bug locks: in-flow stamp, inline redaction bars, drop-cap scoping, canonical
// reward header order, no hardcoded channel meta, harmonised SMS bubbles, single-line audio status.
import { resolveBlueprintProps, type BlueprintPropValue } from '@kn/core/gimmicks';
import { afterEach, describe, expect, it } from 'vitest';
import { artifactDocEngine } from './artifact-doc/index.ts';
import { CSS as DOC_CSS } from './artifact-doc/styles.ts';
import { CSS as AUDIO_CSS } from './audio-bed/styles.ts';
import { setup as setupC } from './batch-c-setup.ts';
import { BATCH_A } from './blueprints/batch-a.ts';
import { chatThreadEngine } from './chat-thread/index.ts';
import { CSS as CHAT_CSS } from './chat-thread/styles.ts';
import { frameHudEngine } from './frame-hud/index.ts';
import { CSS as HUD_CSS } from './frame-hud/styles.ts';
import { createTestContext, type TestContext } from './shared/test-context.ts';
import { textAlchemyEngine } from './text-alchemy/index.ts';
import type { GimmickEngine } from '@kn/core/gimmicks';

let t: TestContext | null = null;
afterEach(() => {
  t?.dispose();
  t = null;
  document.body.replaceChildren();
});

function mount(
  engine: GimmickEngine,
  id: string,
  over: Record<string, BlueprintPropValue> = {},
): HTMLElement {
  t = createTestContext('high');
  const host = document.createElement('div');
  document.body.append(host);
  const bp = BATCH_A.find((b) => b.id === id)!;
  const res = resolveBlueprintProps(bp, over);
  if (!res.ok) throw new Error(res.errors.join(';'));
  engine.mount(host, bp, res.props, t.ctx);
  return host.firstElementChild as HTMLElement;
}

describe('05A artifact-doc stamp', () => {
  it('sits in an in-flow grid head beside the heading, never absolutely positioned', () => {
    const d = mount(artifactDocEngine, 'police-dossier');
    const head = d.querySelector('.kn-e-artifact-doc__head')!;
    expect(head.querySelector('.kn-e-artifact-doc__heading')).not.toBeNull();
    expect(head.querySelector('.kn-e-artifact-doc__stamp')).not.toBeNull();
    expect(DOC_CSS).not.toMatch(/__stamp\{[^}]*position:absolute/);
    expect(DOC_CSS).toMatch(/__head\{display:grid;grid-template-columns:minmax\(0,1fr\) auto/);
  });
  it('drops the stamp column when there is no stamp', () => {
    const d = mount(artifactDocEngine, 'police-dossier', { stamp: '' });
    expect(d.querySelector('.kn-e-artifact-doc__head--nostamp')).not.toBeNull();
    expect(d.querySelector('.kn-e-artifact-doc__stamp')).toBeNull();
  });
});

describe('05A text-alchemy redaction', () => {
  it('renders bars as inline span toggles (a <button> always lays out inline-block)', () => {
    const r = mount(textAlchemyEngine, 'redacted-file');
    const bars = r.querySelectorAll<HTMLElement>('.kn-e-text-alchemy__bar');
    expect(bars.length).toBeGreaterThan(0);
    for (const b of bars) {
      expect(b.tagName).toBe('SPAN');
      expect(b.getAttribute('role')).toBe('button');
      expect(b.tabIndex).toBe(0);
    }
    bars[0]!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    expect(bars[0]!.getAttribute('aria-pressed')).toBe('true');
  });
});

describe('05A frame-hud', () => {
  it('scopes drop caps to classical decree artifacts only', () => {
    expect(HUD_CSS).toContain(
      '.kn-e-frame-hud[data-archetype=artifact][data-layout=decree] .kn-e-frame-hud__line:first-child::first-letter',
    );
    expect(HUD_CSS).not.toMatch(/--decree \.kn-e-frame-hud__line:first-child::first-letter/);
  });
  it('orders ceremonial headers eyebrow -> title -> badge, never badge above the eyebrow', () => {
    const d = mount(frameHudEngine, 'royal-decree', { badge: 'EPIC' });
    const order = [...d.querySelectorAll('.kn-e-frame-hud__htxt, h3, .kn-e-frame-hud__badge')];
    expect(order.map((n) => n.className.replace('kn-e-frame-hud__', ''))).toEqual([
      'htxt',
      'title',
      'badge',
    ]);
    expect(HUD_CSS).not.toMatch(/__badge\{[^}]*order:-1/);
  });
  it('keeps the badge inline in the top bar for system HUDs', () => {
    const d = mount(frameHudEngine, 'system-notification', { badge: 'NEW' });
    expect(d.querySelector('.kn-e-frame-hud__hdr .kn-e-frame-hud__badge')).not.toBeNull();
  });
});

describe('06A centred bounty / tarot frame-hud', () => {
  function mountLayout(layout: 'bounty' | 'tarot'): HTMLElement {
    t = createTestContext('high');
    const host = document.createElement('div');
    document.body.append(host);
    const base = BATCH_A.find((b) => b.id === 'system-notification')!;
    const bp = { ...base, visual: { ...base.visual, layout } };
    const res = resolveBlueprintProps(bp, {});
    if (!res.ok) throw new Error(res.errors.join(';'));
    frameHudEngine.mount(host, bp, res.props, t.ctx);
    return host.firstElementChild as HTMLElement;
  }
  it.each(['bounty', 'tarot'] as const)('%s: no status dot under the ornament', (layout) => {
    const d = mountLayout(layout);
    expect(d.getAttribute('data-layout')).toBe(layout);
    expect(d.querySelector('.kn-status-dot')).toBeNull();
    t?.dispose();
    t = null;
  });
  it('swaps the detached left rail for hairline dividers and hides any dot by CSS', () => {
    for (const l of ['bounty', 'tarot']) {
      const sel = `.kn-e-frame-hud[data-layout=${l}] .kn-e-frame-hud__line`;
      expect(HUD_CSS).toContain(sel);
      expect(HUD_CSS).toContain(`.kn-e-frame-hud[data-layout=${l}] .kn-status-dot`);
    }
    expect(HUD_CSS).toMatch(
      /data-layout=tarot\] \.kn-e-frame-hud__line\{\s*border-left:none;padding-left:0;text-align:center;padding-block:5px;border-top:1px solid var\(--dna-rule\)\}/,
    );
    expect(HUD_CSS).toMatch(/data-layout=tarot\] \.kn-status-dot\{display:none\}/);
  });
  it('keeps the status dot on bar layouts', () => {
    const d = mount(frameHudEngine, 'system-notification');
    expect(d.querySelector('.kn-e-frame-hud__hdr .kn-status-dot')).not.toBeNull();
  });
});

describe('05A chat-thread', () => {
  it('renders no channel meta unless one is named', () => {
    const d = mount(chatThreadEngine, 'sms-intercept', { encryption: 'open' });
    expect(d.querySelector('.kn-e-chat-thread__enc')?.textContent).toBe('OPEN CHANNEL');
    expect(CHAT_CSS).toMatch(
      /\[data-side=right\] \.kn-e-chat-thread__text\{[^}]*color:var\(--dna-ink\)/,
    );
    expect(CHAT_CSS).toContain('color-mix(in oklch,var(--kn-e-accent) 22%');
    t?.dispose();
    t = createTestContext('high');
    const host = document.createElement('div');
    const bp = BATCH_A.find((b) => b.id === 'sms-intercept')!;
    const res = resolveBlueprintProps(bp, {});
    if (!res.ok) throw new Error(res.errors.join(';'));
    chatThreadEngine.mount(host, bp, { ...res.props, encryption: '' }, t.ctx);
    expect(host.querySelector('.kn-e-chat-thread__enc')).toBeNull();
    expect(host.textContent).not.toContain('AES-Q');
  });
});

describe('05A audio-bed', () => {
  it('puts the status in its own nowrap badge beside the EQ', () => {
    const { root } = setupC('rain-on-tin', 'high');
    const status = root.querySelector('.kn-e-audio-bed__status')!;
    expect(status.textContent).toBe('crossfade 4 s');
    expect(root.querySelector('.kn-e-audio-bed__label')!.textContent).toBe('Rain');
    expect(status.nextElementSibling?.classList.contains('kn-eq')).toBe(true);
    expect(AUDIO_CSS).toMatch(/__status\{[^}]*white-space:nowrap/);
  });
});
