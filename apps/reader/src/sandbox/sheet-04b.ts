// OVERHAUL-04B contact sheets (Playwright QA shots):
//   ?sheet=arch&theme=dark|light&dna=noir-rain   the 4 Physical Archetypes side by side
//   ?sheet=speculative&theme=dark|light          8 Batch-2 Genre DNAs × frame-hud + artifact-doc
//   ?sheet=grounded&theme=dark|light             8 Batch-3 Grounded DNAs × artifact-doc + frame-hud
// Sets body[data-ready] once every card has mounted and its beat has landed.
import {
  DNA_ARCHETYPE_NAMES,
  DNA_CATEGORY_IDS,
  isDnaArchetypeId,
  type DnaArchetypeId,
} from '@kn/core/dna/archetypes';
import { qualityTiers, type QualityTier } from '@kn/core/renderer';
import { GROUNDED_3D } from '@kn/engines/blueprints';
import { h } from '../dom.ts';
import { createAudioBus } from '../runtime/audio-bus.ts';
import { BlueprintHost } from '../runtime/blueprint-host.ts';
import { dispatchTierChange, seedTier } from '../runtime/tier-bus.ts';

const q = new URLSearchParams(location.search);
const audio = createAudioBus();
const tier: QualityTier = qualityTiers.find((t) => t === q.get('tier')) ?? 'high';
const dnaParam = q.get('dna');
const baseDna: DnaArchetypeId = isDnaArchetypeId(dnaParam) ? dnaParam : 'noir-rain';
const light = document.documentElement.dataset.theme === 'warm';
const mode = q.get('sheet');
seedTier(tier, false);
window.__knTier = (t, calm) => dispatchTierChange(t, calm);
document.body.classList.add('sb-sheet');
const inline = Object.fromEntries(GROUNDED_3D.map((b) => [b.id, b]));

const css = document.createElement('style');
css.textContent = `
.sb-sheet{padding:16px}
.sb-sheet h1{font:600 18px/1.3 system-ui,sans-serif;margin:0 0 12px}
.sb-grid{display:grid;grid-template-columns:repeat(auto-fill,360px);gap:18px;align-items:start}
.sb-col{display:flex;flex-direction:column;gap:6px;width:360px}
.sb-col>h2{font:600 15px/1.3 system-ui,sans-serif;margin:4px 0}
.sb-cell{width:360px;padding:0 12px 6px;border-radius:12px;background:var(--dna-page-bg,var(--bg));
outline:1px solid color-mix(in srgb,currentColor 12%,transparent)}
.sb-cell>p{font:500 11px/1.4 ui-monospace,monospace;opacity:.75;margin:8px 0 0}
.sb-cell .kn-module{margin:0}`;
document.head.append(css);

const hosts: BlueprintHost[] = [];
const cell = (id: string, dna: DnaArchetypeId): HTMLElement => {
  const slot = h('div', { class: 'kn-block kn-module is-in', 'data-sheet-slot': id });
  const root = h('div', { class: 'sb-cell kn-main' }, h('p', {}, id), slot);
  hosts.push(
    new BlueprintHost(
      { moduleId: 'kn-blueprint', moduleVersion: 1, props: { blueprintId: id } },
      slot,
      tier,
      { audio, resolveAsset: (p) => p, dnaRoot: root, visualDna: dna, blueprints: inline },
    ),
  );
  return root;
};
const col = (title: string, ids: string[], dna: DnaArchetypeId): HTMLElement =>
  h('div', { class: 'sb-col' }, h('h2', {}, title), ...ids.map((id) => cell(id, dna)));

const grid = h('div', { class: 'sb-grid' });
let title: string;
if (mode === 'arch') {
  const ARCH: [string, string[]][] = [
    ['A · Diegetic instruments', ['system-notification', 'cyberbrain-link', 'sanity-gauge']],
    ['B · Physical paper', ['police-dossier', 'torn-diary', 'wax-seal-letter']],
    [
      'C · Frameless prose',
      ['gaslight-rewrite', 'lore-footnote', 'dual-pov-split', 'cherry-blossom-drift'],
    ],
    [
      'D · Stage instruments',
      ['rain-on-tin', 'dice-throw-3d', 'heirloom-coin-toss', 'brass-desk-compass'],
    ],
  ];
  for (const [name, ids] of ARCH) grid.append(col(name, ids, baseDna));
  title = `4 Physical Archetypes · ${DNA_ARCHETYPE_NAMES[baseDna]}`;
} else {
  const grounded = mode === 'grounded';
  const ids = grounded
    ? ['police-dossier', 'system-notification']
    : ['system-notification', 'police-dossier'];
  for (const dna of DNA_CATEGORY_IDS[grounded ? 'grounded' : 'genre'])
    grid.append(col(DNA_ARCHETYPE_NAMES[dna], ids, dna));
  title = `Anti-Sameness · 8 ${grounded ? 'Grounded & Literary' : 'Speculative & Genre'} DNAs`;
}
document.body.append(h('h1', {}, `${title} · ${light ? 'light' : 'dark'} · ${tier}`), grid);

void (async () => {
  await Promise.all(hosts.map((host) => host.mount()));
  await Promise.race([
    Promise.all(hosts.map((host) => host.trigger())),
    new Promise((r) => setTimeout(r, 9000)),
  ]);
  document.body.dataset.ready = '1';
})();
