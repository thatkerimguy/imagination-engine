// OVERHAUL-05 Gate 5 contact sheet: `?sheet=pack&theme=dark|light&tier=high`.
// Ships NO blueprints: the Gimmick Factory critic injects a pack page at runtime through
// `window.__knLoadPackSheet(pack, dnaId, theme)`, so the 100 production blueprints never enter
// any reader chunk. Renders up to 20 cards (4 columns x 5 rows of 360 px cells), then sets
// body[data-ready] once every card has mounted and its beat has landed.
import {
  DNA_ARCHETYPE_NAMES,
  isDnaArchetypeId,
  type DnaArchetypeId,
} from '@kn/core/dna/archetypes';
import type { GimmickBlueprint } from '@kn/core/gimmicks';
import { qualityTiers, type QualityTier } from '@kn/core/renderer';
import { h } from '../dom.ts';
import { createAudioBus } from '../runtime/audio-bus.ts';
import { BlueprintHost } from '../runtime/blueprint-host.ts';
import { dispatchTierChange, seedTier } from '../runtime/tier-bus.ts';

interface PackSheet {
  packId: string;
  title: string;
  page?: number;
  pages?: number;
  blueprints: GimmickBlueprint[];
}

declare global {
  interface Window {
    __knLoadPackSheet?: (
      pack: PackSheet,
      dnaId: string,
      theme: 'dark' | 'light',
    ) => Promise<number>;
  }
}

const MAX = 20;
const q = new URLSearchParams(location.search);
const tier: QualityTier = qualityTiers.find((t) => t === q.get('tier')) ?? 'high';
const audio = createAudioBus();
seedTier(tier, false);
window.__knTier = (t, calm) => dispatchTierChange(t, calm);
document.body.classList.add('sb-sheet');

const css = document.createElement('style');
css.textContent = `
.sb-sheet{padding:16px}
.sb-sheet h1{font:600 18px/1.3 system-ui,sans-serif;margin:0 0 12px}
.sb-grid{display:grid;grid-template-columns:repeat(4,360px);gap:18px;align-items:start}
.sb-cell{width:360px;box-sizing:border-box;padding:0 12px 6px;border-radius:12px;
background:var(--dna-page-bg,var(--bg));outline:1px solid color-mix(in srgb,currentColor 12%,transparent)}
.sb-cell>p{font:500 11px/1.4 ui-monospace,monospace;opacity:.75;margin:8px 0 0}
.sb-cell .kn-module{margin:0}`;
document.head.append(css);

let hosts: BlueprintHost[] = [];

window.__knLoadPackSheet = async (pack, dnaId, theme) => {
  for (const host of hosts) host.dispose();
  hosts = [];
  document.body.replaceChildren();
  delete document.body.dataset.ready;
  document.documentElement.dataset.theme = theme === 'light' ? 'warm' : 'dark';
  const dna: DnaArchetypeId = isDnaArchetypeId(dnaId) ? dnaId : 'noir-rain';
  const list = pack.blueprints.slice(0, MAX);
  const inline = Object.fromEntries(list.map((b) => [b.id, b]));
  const grid = h('div', { class: 'sb-grid' });
  for (const bp of list) {
    const slot = h('div', { class: 'kn-block kn-module is-in', 'data-sheet-slot': bp.id });
    const cell = h(
      'div',
      { class: 'sb-cell kn-main' },
      h('p', {}, `${bp.engine} · ${bp.id}`),
      slot,
    );
    hosts.push(
      new BlueprintHost(
        { moduleId: 'kn-blueprint', moduleVersion: bp.version, props: { blueprintId: bp.id } },
        slot,
        tier,
        { audio, resolveAsset: (p) => p, dnaRoot: cell, visualDna: dna, blueprints: inline },
      ),
    );
    grid.append(cell);
  }
  const pageNote =
    pack.pages && pack.pages > 1 ? ` · page ${(pack.page ?? 0) + 1}/${pack.pages}` : '';
  document.body.append(
    h(
      'h1',
      {},
      `${pack.title} · ${list.length} blueprints${pageNote} · ${DNA_ARCHETYPE_NAMES[dna]} · ${theme} · ${tier}`,
    ),
    grid,
  );
  await Promise.all(hosts.map((host) => host.mount()));
  await Promise.race([
    Promise.all(hosts.map((host) => host.trigger())),
    new Promise((r) => setTimeout(r, 9000)),
  ]);
  document.body.dataset.ready = '1';
  return list.length;
};
document.body.dataset.sheetHost = '1';
