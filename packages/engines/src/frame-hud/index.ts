// frame-hud: LitRPG panels, bounty boards, tarot cards, royal decrees, terminals. One 0.8 s
// scanline sweep + staggered line fades on high, a 0.25 s fade on lite, a static card when reduced.
import {
  ACCENT_ROLES,
  propList,
  propText,
  type AccentRole,
  type GimmickEngine,
} from '@kn/core/gimmicks';
import { accentVar, cls, el, injectEngineStyle } from '../shared/dom-safe.ts';
import { cue, mountFrame, stagger, variantOf } from '../shared/kit.ts';
import { readActions, readViews } from '../shared/multi-view.ts';
import { createBeat } from './beat.ts';
import { diamondDivider, waxSeal } from './heraldry.ts';
import { CSS } from './styles.ts';
import { buildActions, buildTabs } from './views.ts';

const LAYOUTS = ['system', 'bounty', 'tarot', 'decree', 'terminal'] as const;
const STEP_MS = 50;
const c = (part: string): string => cls('frame-hud', part);

export const frameHudEngine: GimmickEngine = {
  id: 'frame-hud',
  mount(host, blueprint, props, ctx) {
    injectEngineStyle('frame-hud', CSS);
    const layout = variantOf(blueprint, props, 'layout', LAYOUTS);
    const header = propText(props, 'header');
    const { root, body } = mountFrame(host, blueprint, ctx, {
      layout,
      archetype: layout === 'decree' ? 'artifact' : 'diegetic',
      label: header || propText(props, 'title'),
    });
    const role = props.accentRole;
    if (typeof role === 'string' && (ACCENT_ROLES as readonly string[]).includes(role)) {
      root.style.setProperty('--kn-e-accent', accentVar(role as AccentRole));
    }
    const lines = propList(props, 'lines');
    const badge = propText(props, 'badge');
    const classical = layout === 'decree';
    // Canonical hierarchy: eyebrow -> title -> badge. Ceremonial (centred) layouts put the badge
    // on its own row under the title; bar layouts keep it right-aligned inside the top bar.
    const ceremonial = layout === 'bounty' || layout === 'tarot' || classical;
    const badgeEl = el('span', { class: c('badge') }, badge);
    const footer = el('p', { class: c('ftr') }, propText(props, 'footer'));
    if (classical) footer.append(waxSeal());
    const makeLine = (text: string, i: number): HTMLElement => {
      const m = layout === 'system' ? /^([^:]{1,26}:)(\s+)(.+)$/.exec(text) : null;
      const li = m
        ? el(
            'li',
            { class: `${c('line')} ${c('kv')}` },
            el('span', { class: c('k') }, `${m[1]!}${m[2]!}`),
            el('span', { class: c('v') }, m[3]!),
          )
        : el('li', { class: c('line') }, text);
      li.style.setProperty('--d', `${stagger(ctx, i, STEP_MS)}ms`);
      return li;
    };
    const views = readViews(props);
    const actions = readActions(props);
    const firstView = views[0];
    const shown = firstView ? firstView.lines : lines;
    const ul = el('ul', { class: c('lines') }, ...shown.map(makeLine));
    const tabs = views.length ? buildTabs(views, ctx, root, ul, badgeEl, badge, makeLine) : null;
    body.append(
      el(
        'div',
        { class: c('hdr') },
        // Ceremonial cards carry the ◆ / arcana ornament instead: never a status dot under it.
        ceremonial ? null : el('i', { class: 'kn-status-dot', 'aria-hidden': 'true' }),
        el('span', { class: c('htxt') }, header),
        ceremonial ? null : badgeEl,
      ),
      ...(classical ? [diamondDivider()] : []),
      el('h3', { class: c('title') }, propText(props, 'title')),
      ...(ceremonial && badge ? [el('p', { class: c('badgerow') }, badgeEl)] : []),
      ...(tabs ? [tabs.bar] : []),
      ul,
      ...(actions.length ? [buildActions(actions, ctx, root)] : []),
      footer,
    );
    root.append(
      el('div', { class: c('sweep'), 'aria-hidden': 'true' }, el('div', { class: c('sheen') })),
    );
    const duration = (): number =>
      ctx.tier === 'lite' ? 250 : stagger(ctx, shown.length, STEP_MS) + 800;
    return createBeat(ctx, root, duration, () => cue(ctx, blueprint, props));
  },
};

export default frameHudEngine;
