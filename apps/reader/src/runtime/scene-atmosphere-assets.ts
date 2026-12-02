// Layer 2 Scene Atmosphere styles and CC0 sample URL index (imported lazily by scene-atmosphere.ts).
import provenance from '../../../../docs/AUDIO-PROVENANCE.json';

interface ProvenanceAsset {
  id: string;
  file: string;
}

export const SAMPLE_URLS: ReadonlyMap<string, readonly string[]> = (() => {
  const m = new Map<string, string[]>();
  for (const a of (provenance.assets ?? []) as ProvenanceAsset[]) {
    if (!a?.id || !a?.file) continue;
    const url = `./audio/${a.file.replace(/^\.\//, '')}`;
    const list = m.get(a.id) ?? [];
    list.push(url);
    m.set(a.id, list);
  }
  return m;
})();

const CSS = `
.kn-scene-particles,.kn-scene-lighting{position:fixed;inset:0;pointer-events:none;z-index:2;opacity:0;transition:opacity 850ms ease;contain:strict}
.kn-scene-particles.is-on{opacity:.85}
.kn-scene-particles canvas{width:100%;height:100%;display:block}
.kn-scene-lighting.is-on{opacity:var(--kn-l-i,.3)}
.kn-scene-lighting[data-lighting=crt-scanline]{background:repeating-linear-gradient(to bottom,transparent 0 3px,color-mix(in srgb,var(--dna-bg,#000) 55%,transparent) 3px 6px),radial-gradient(ellipse at 50% 50%,transparent 55%,color-mix(in srgb,var(--dna-accent,#4fd1c5) 26%,transparent) 100%)}
.kn-scene-lighting[data-lighting=frost-creep]{background:radial-gradient(ellipse at 50% 55%,transparent 38%,color-mix(in srgb,var(--dna-accent-2,#bfe3ff) 55%,var(--dna-ink,#fff)) 100%)}
.kn-scene-lighting[data-lighting=cockpit-red-alert]{background:radial-gradient(ellipse at 50% 50%,transparent 40%,var(--dna-warn,#b3202a) 100%)}
.kn-scene-lighting[data-lighting=sepia-memory]{background:radial-gradient(ellipse at 50% 50%,transparent 30%,color-mix(in srgb,var(--dna-warn,#d9a35f) 55%,transparent) 100%)}
.kn-scene-lighting[data-lighting=soft-spotlight]{background:radial-gradient(circle at 50% 40%,transparent 0 22%,color-mix(in srgb,var(--dna-bg,#050507) 85%,transparent) 68%)}
@media (prefers-reduced-motion:reduce){.kn-scene-particles,.kn-scene-lighting{display:none}}`;

export function ensureAtmosphereStyle(): void {
  if (document.querySelector('style[data-kn-scene-atmo]')) return;
  const s = document.createElement('style');
  s.dataset.knSceneAtmo = '1';
  s.textContent = CSS;
  document.head.append(s);
}
