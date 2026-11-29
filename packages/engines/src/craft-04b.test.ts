// @vitest-environment happy-dom
// OVERHAUL-04B craft recipes: archetype classes and recipe structure per engine.
import { resolveBlueprintProps, type EngineTier } from '@kn/core/gimmicks';
import { afterEach, describe, expect, it } from 'vitest';
import { artifactDocEngine } from './artifact-doc/index.ts';
import { setup as setupB, btnOf } from './batch-b-setup.ts';
import { setup as setupC } from './batch-c-setup.ts';
import { BATCH_A } from './blueprints/batch-a.ts';
import { chatThreadEngine } from './chat-thread/index.ts';
import { frameHudEngine } from './frame-hud/index.ts';
import { createTestContext, type TestContext } from './shared/test-context.ts';
import { textAlchemyEngine } from './text-alchemy/index.ts';
import tactileReveal from './tactile-reveal/index.ts';
import telemetryMeter from './telemetry-meter/index.ts';
import kineticProse from './kinetic-prose/index.ts';
import type { GimmickEngine } from '@kn/core/gimmicks';

let t: TestContext | null = null;
afterEach(() => {
  t?.dispose();
  t = null;
  document.body.replaceChildren();
});

function mountA(engine: GimmickEngine, id: string, tier: EngineTier = 'high'): HTMLElement {
  t = createTestContext(tier);
  const host = document.createElement('div');
  document.body.append(host);
  const bp = BATCH_A.find((b) => b.id === id)!;
  const res = resolveBlueprintProps(bp, {});
  if (!res.ok) throw new Error(res.errors.join(';'));
  engine.mount(host, bp, res.props, t.ctx);
  return host.firstElementChild as HTMLElement;
}

describe('04B archetypes: batch A', () => {
  it('frame-hud: HUD is diegetic with status dot; decree is artifact with diamond divider and seal', () => {
    const hud = mountA(frameHudEngine, 'system-notification');
    expect(hud.classList.contains('kn-arch-diegetic')).toBe(true);
    expect(hud.querySelector('.kn-status-dot')).not.toBeNull();
    const decree = mountA(frameHudEngine, 'royal-decree');
    expect(decree.classList.contains('kn-arch-artifact')).toBe(true);
    expect(decree.querySelector('.kn-e-frame-hud__div polygon')).not.toBeNull();
    expect(decree.querySelector('.kn-e-frame-hud__seal')).not.toBeNull();
  });

  it('chat-thread: rows are full width (sender + time over text); sms is a bracket-free stage', () => {
    const cyber = mountA(chatThreadEngine, 'cyberbrain-link', 'reduced');
    expect(cyber.classList.contains('kn-arch-diegetic')).toBe(true);
    const row = cyber.querySelector('li')!;
    expect(row.querySelector('.kn-e-chat-thread__meta .kn-e-chat-thread__sender')).not.toBeNull();
    expect(row.children).toHaveLength(2);
    const sms = mountA(chatThreadEngine, 'sms-intercept', 'reduced');
    expect(sms.classList.contains('kn-arch-stage')).toBe(true);
    expect(sms.querySelector('.kn-e-orn')).toBeNull();
    expect(sms.querySelector('.kn-e-chat-thread__signal rect')).not.toBeNull();
  });

  it('chat-thread sms typing dots appear only on high', () => {
    const sms = mountA(chatThreadEngine, 'sms-intercept', 'high');
    expect(sms.querySelector('.kn-e-chat-thread__typing')).toBeNull();
  });

  it('artifact-doc: dossier tab + stamp, diary deckle edges, all artifact', () => {
    const d = mountA(artifactDocEngine, 'police-dossier');
    expect(d.classList.contains('kn-arch-artifact')).toBe(true);
    expect(d.querySelector('.kn-e-artifact-doc__tab .kn-e-artifact-doc__staple')).not.toBeNull();
    expect(d.querySelector('.kn-stamp .kn-e-artifact-doc__stamp-in')).not.toBeNull();
    const diary = mountA(artifactDocEngine, 'torn-diary');
    const svgs = diary.querySelectorAll('svg[viewBox="0 0 360 11"]');
    expect(svgs).toHaveLength(2);
    expect(svgs[0]!.getAttribute('preserveAspectRatio')).toBe('none');
  });

  it('text-alchemy: gaslight is frameless with a rail, redact is an artifact with a live counter', () => {
    const g = mountA(textAlchemyEngine, 'gaslight-rewrite');
    expect(g.classList.contains('kn-arch-frameless')).toBe(true);
    expect(g.querySelector('.kn-e-orn')).toBeNull();
    expect(g.querySelector('.kn-gaslight-rail')).not.toBeNull();
    expect(g.querySelector('.kn-ink-morph')).not.toBeNull();
    const r = mountA(textAlchemyEngine, 'redacted-file');
    expect(r.classList.contains('kn-arch-artifact')).toBe(true);
    const count = r.querySelector('.kn-e-text-alchemy__count')!;
    expect(count.textContent).toBe('0 / 3 revealed');
    const bar = r.querySelector<HTMLElement>('[role="button"][aria-pressed=false]')!;
    bar.click();
    expect(bar.getAttribute('aria-pressed')).toBe('true');
    expect(count.textContent).toBe('1 / 3 revealed');
    r.querySelector<HTMLButtonElement>('button[aria-label="Re-redact"]')!.click();
    expect(count.textContent).toBe('0 / 3 revealed');
  });
});

describe('04B archetypes: batch B', () => {
  it('tactile-reveal: envelope flap + wax in wax-seal, well + ridges in biometric', () => {
    const w = setupB(tactileReveal, 'wax-seal-letter', 'high').root;
    expect(w.classList.contains('kn-arch-artifact')).toBe(true);
    expect(w.querySelector('polygon[points="0,0 360,0 180,86"]')).not.toBeNull();
    const b = setupB(tactileReveal, 'biometric-lock', 'high').root;
    expect(b.classList.contains('kn-arch-diegetic')).toBe(true);
    expect(b.querySelectorAll('.kn-e-tactile-reveal__print').length).toBeGreaterThan(3);
  });

  it('fog-wipe is a plain 1-tap button in reduced and switches live', () => {
    const { root, t: tc } = setupB(tactileReveal, 'wax-seal-letter', 'high', {
      mechanism: 'fog-wipe',
    });
    expect(btnOf(root).style.touchAction).toBe('none');
    tc.setTier('reduced');
    expect(btnOf(root).style.touchAction).toBe('');
    expect(btnOf(root).getAttribute('aria-expanded')).toBe('true');
    expect(root.querySelector('canvas')).toBeNull();
  });

  it('telemetry-meter bars: 16-cell segments and a status badge; diegetic', () => {
    const { root } = setupB(telemetryMeter, 'sanity-gauge', 'reduced');
    expect(root.classList.contains('kn-arch-diegetic')).toBe(true);
    expect(
      root.querySelectorAll('.kn-e-telemetry-meter__seg')[0]!.children.length,
    ).toBeGreaterThanOrEqual(16);
    expect(root.querySelector('.kn-e-telemetry-meter__badge')!.textContent).toBe('UNSTABLE');
  });

  it('kinetic-prose is frameless with no ornament layer', () => {
    const { root } = setupB(kineticProse, 'typewriter-echo', 'reduced');
    expect(root.classList.contains('kn-arch-frameless')).toBe(true);
    expect(root.querySelector('.kn-e-orn')).toBeNull();
  });
});

describe('04B archetypes: batch C', () => {
  it('margin-note, spatial-layout, particle-field are frameless', () => {
    for (const id of ['lore-footnote', 'dual-pov-split', 'ember-storm']) {
      const { root } = setupC(id, 'reduced');
      expect(root.classList.contains('kn-arch-frameless'), id).toBe(true);
      expect(root.querySelector('.kn-e-orn'), id).toBeNull();
    }
    const m = setupC('lore-footnote', 'high').root;
    expect(m.querySelector('button.kn-e-margin-note__pill')!.textContent).toBe('[1]');
  });

  it('particle-field band is feathered with mask-image', () => {
    setupC('ember-storm', 'high');
    const css = document.head.querySelector('style[data-kn-engine="particle-field"]')!.textContent!;
    expect(css).toContain('-webkit-mask-image:linear-gradient(to bottom,transparent 0%,#000 22%');
  });

  it('screen-fx, audio-bed, audio-stinger are stage archetypes; eq is flat in reduced', () => {
    for (const id of ['frost-creep-chill', 'blade-unsheathe']) {
      expect(setupC(id, 'reduced').root.classList.contains('kn-arch-stage'), id).toBe(true);
    }
    const bed = setupC('rain-on-tin', 'reduced').root;
    expect(bed.classList.contains('kn-arch-stage')).toBe(true);
    const eq = bed.querySelector<HTMLElement>('.kn-eq')!;
    expect(eq.querySelectorAll('.kn-eq-bar')).toHaveLength(4);
    expect(eq.dataset.playing).toBe('false');
  });
});
