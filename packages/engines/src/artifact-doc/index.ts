// artifact-doc: dossiers, diaries, newsprint, tickets, contracts. The frame supplies the surface
// tile; the beat is one stamp landing (scale 1.4 -> 1, 350 ms) with the blueprint cue.
import { propList, propText, type GimmickEngine } from '@kn/core/gimmicks';
import { cls, el, injectEngineStyle } from '../shared/dom-safe.ts';
import { ornamentAllowed } from '../shared/archetypes-css.ts';
import { cue, mountFrame, variantOf } from '../shared/kit.ts';
import { createBeat } from '../frame-hud/beat.ts';
import { deckle, folderTab } from './decor.ts';
import { readPages } from '../shared/multi-view.ts';
import { folioItems, ledgerRows } from './ledger.ts';
import { buildPager } from './pages.ts';
import { CSS } from './styles.ts';

const DOC_TYPES = [
  'dossier',
  'diary',
  'newsprint',
  'ticket',
  'contract',
  'manifest-ledger',
  'program-folio',
] as const;
const c = (part: string): string => cls('artifact-doc', part);

export const artifactDocEngine: GimmickEngine = {
  id: 'artifact-doc',
  mount(host, blueprint, props, ctx) {
    injectEngineStyle('artifact-doc', CSS);
    const layout = variantOf(blueprint, props, 'docType', DOC_TYPES);
    const heading = propText(props, 'heading');
    const stamp = propText(props, 'stamp');
    const { root, body } = mountFrame(host, blueprint, ctx, {
      layout,
      archetype: 'artifact',
      label: heading,
      tag: 'article',
      // Dossiers mount their paper sheet inside a transparent root (ornament goes on the sheet);
      // stamped docs omit top-right ornaments so nothing collides with the rubber stamp.
      ornament: layout !== 'dossier' && !stamp,
    });
    const signature = propText(props, 'signature');
    const refNo = propText(props, 'referenceNo');
    const entries = [...propList(props, 'body'), ...propList(props, 'lines')];
    const paras = el('div', { class: c('paras') });
    if (layout === 'manifest-ledger') {
      paras.setAttribute('role', 'table');
      paras.append(...ledgerRows(entries));
    } else if (layout === 'program-folio') {
      paras.append(...folioItems(entries));
    } else {
      paras.append(...propList(props, 'body').map((p) => el('p', {}, p)));
    }
    const pages =
      layout === 'manifest-ledger' || layout === 'program-folio' ? [] : readPages(props);
    const pager = pages.length ? buildPager(pages, ctx, root, paras) : null;
    const content: Array<Node | null> = [
      layout === 'diary' ? deckle(true) : null,
      // In-flow grid header: the stamp reserves its own column, so it can never sit on the title.
      el(
        'div',
        { class: stamp ? c('head') : `${c('head')} ${c('head')}--nostamp` },
        el(
          'div',
          { class: c('top') },
          el('span', { class: c('ref') }, refNo),
          el('h3', { class: c('heading') }, heading),
        ),
        stamp
          ? el(
              'span',
              { class: `${c('stamp')} kn-stamp` },
              el('span', { class: c('stamp-in') }, stamp),
            )
          : null,
      ),
      el('div', { class: c('meta') }, ...propList(props, 'meta').map((m) => el('span', {}, m))),
      paras,
    ];
    if (pager) content.push(pager);
    if (signature) content.push(el('p', { class: c('sig') }, signature));
    if (layout === 'diary') content.push(deckle(false));
    const nodes = content.filter((n): n is Node => n !== null);
    if (layout === 'dossier') {
      // In-flow folder tab directly above the bordered paper sheet so their borders fuse cleanly.
      const sheet = el('div', { class: c('sheet') }, ...nodes);
      const v = blueprint.visual;
      const grammar = v.ornament === 'inherit' ? ctx.dna.ornament.grammar : v.ornament;
      if (!stamp && ornamentAllowed('artifact', grammar)) sheet.prepend(ctx.ornamentSvg(grammar));
      body.append(folderTab(refNo), sheet);
    } else {
      body.append(...nodes);
    }
    return createBeat(
      ctx,
      root,
      () => (ctx.tier === 'lite' ? 250 : 350),
      () => cue(ctx, blueprint, props),
    );
  },
};

export default artifactDocEngine;
