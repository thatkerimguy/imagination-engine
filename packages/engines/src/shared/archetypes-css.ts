// The 4 Physical Archetypes law (OVERHAUL-04B). Every engine card declares WHAT physical object
// it is, via `mountFrame(..., { archetype })` → `.kn-arch-<a>` + `data-ornament`:
//   A diegetic  — precision instruments: specular hairline, DNA-adaptive silhouettes.
//   B artifact  — paper & tactile objects: warmer sheet, drop shadow, never sci-fi brackets.
//   C frameless — editorial prose: zero outer box, lives in the page whitespace.
//   D stage     — acoustic / tabletop instruments: architectural strip or plaque.
// Selectors are `.kn-e.kn-arch-*` so they outrank the legacy `.kn-e[data-border=*]` rules.
import type { OrnamentGrammar } from '@kn/core/dna';

export const PHYSICAL_ARCHETYPES = ['diegetic', 'artifact', 'frameless', 'stage'] as const;
export type PhysicalArchetype = (typeof PHYSICAL_ARCHETYPES)[number];

/** Sci-fi / instrument grammars that must never decorate a paper artifact. */
export const INSTRUMENT_GRAMMARS: ReadonlySet<OrnamentGrammar> = new Set<OrnamentGrammar>([
  'cyber-brackets',
  'chamfer-tech',
  'orbital-crosshair',
  'rivet-stencil',
  'clinical-ruler',
  'rune-notch',
]);

/** Whether a card of this archetype mounts the DNA ornament layer for `grammar`. */
export function ornamentAllowed(arch: PhysicalArchetype, grammar: OrnamentGrammar): boolean {
  if (arch === 'frameless' || arch === 'stage') return false;
  if (arch === 'artifact') return !INSTRUMENT_GRAMMARS.has(grammar);
  return true;
}

export const ARCHETYPE_CSS = `
.kn-e.kn-arch-diegetic{background-color:var(--dna-surface);border:1px solid var(--dna-border);border-radius:var(--dna-radius);overflow:hidden}
.kn-e.kn-arch-diegetic::before{content:'';position:absolute;top:0;left:0;right:0;height:1px;background:var(--dna-specular,none);pointer-events:none;z-index:3}
.kn-e.kn-arch-diegetic[data-ornament=chamfer-tech],.kn-e.kn-arch-diegetic[data-ornament=orbital-crosshair]{
clip-path:polygon(11px 0,calc(100% - 11px) 0,100% 11px,100% calc(100% - 11px),calc(100% - 11px) 100%,11px 100%,0 calc(100% - 11px),0 11px);border-radius:0}
.kn-e.kn-arch-diegetic[data-ornament=clinical-ruler]{border-top:3px solid var(--dna-accent)}
.kn-e.kn-arch-diegetic[data-ornament=rivet-stencil],.kn-e.kn-arch-diegetic[data-ornament=dossier-stamp]{border-top:3px solid var(--dna-border-strong);border-radius:0}
.kn-e.kn-arch-diegetic[data-ornament=broadsheet-crop]{border-top:3px double var(--dna-border-strong);border-radius:1px}
.kn-e.kn-arch-diegetic[data-ornament=folio-colophon]{border-left-color:transparent;border-right-color:transparent;
border-top:1.5px solid var(--dna-border-strong);border-bottom:1.5px solid var(--dna-border-strong);border-radius:0}
.kn-e.kn-arch-diegetic[data-ornament=heirloom-bookplate],.kn-e.kn-arch-diegetic[data-ornament=bookplate-diamond],
.kn-e.kn-arch-diegetic[data-ornament=illuminated-knot]{box-shadow:inset 0 0 0 3px var(--dna-surface),inset 0 0 0 4px var(--dna-border)}
.kn-e.kn-arch-artifact{background-color:var(--dna-paper-bg,var(--dna-surface));border:1px solid var(--dna-border-strong,var(--dna-border));
border-radius:2px;box-shadow:0 6px 20px rgba(0,0,0,.16);font-family:var(--dna-font-prose,Georgia,serif)}
.kn-e.kn-arch-frameless{padding:6px 2px;background:transparent;border:none;box-shadow:none;border-radius:0;font-family:var(--dna-font-prose,Georgia,serif)}
.kn-e.kn-arch-stage{border-radius:8px;background-color:var(--dna-surface);border:1px solid var(--dna-border);box-shadow:none}
.kn-status-dot{display:inline-block;width:7px;height:7px;border-radius:50%;background:var(--kn-e-accent,var(--dna-accent));
box-shadow:0 0 0 3px var(--dna-accent-soft,transparent);animation:kn-status 1.8s ease-in-out infinite;flex:none}
@keyframes kn-status{50%{opacity:.35}}
.kn-eq{display:inline-flex;align-items:flex-end;gap:2px;height:14px;width:16px;flex:none}
.kn-eq-bar{flex:1;height:22%;background:var(--kn-e-accent,var(--dna-accent));border-radius:1px}
.kn-eq[data-playing=true] .kn-eq-bar{animation:kn-eq 1.1s ease-in-out infinite alternate}
.kn-eq[data-playing=true] .kn-eq-bar:nth-child(2){animation-duration:.9s;animation-delay:-.3s}
.kn-eq[data-playing=true] .kn-eq-bar:nth-child(3){animation-duration:1.3s;animation-delay:-.6s}
.kn-eq[data-playing=true] .kn-eq-bar:nth-child(4){animation-duration:1s;animation-delay:-.15s}
@keyframes kn-eq{from{height:22%}to{height:100%}}
[data-tier=reduced] .kn-anim,[data-tier=reduced] .kn-eq-bar,[data-tier=reduced] .kn-status-dot{animation:none!important;transform:none!important}
[data-tier=reduced] .kn-eq-bar{height:22%!important;background:var(--dna-muted)!important}
@media (prefers-reduced-motion:reduce){.kn-anim,.kn-eq-bar,.kn-status-dot{animation:none!important}}`;
