// Scoped CSS for bespoke-3d's inline Archetype D plaque: felt tabletop (dice, coin) or brushed
// brass (lighter, compass), caption, throw control, SVG dice tumble and the settled badge. The
// 3D spectacle itself lives on the shared fixed WebGL stage.
export const CSS = `
.kn-e.kn-arch-stage[data-plaque=felt]{background-color:var(--dna-felt-bg,var(--dna-surface));
background-image:radial-gradient(ellipse at 50% 35%,rgba(255,255,255,.05),transparent 70%);border-radius:10px;
border:1px solid var(--dna-felt-border,color-mix(in srgb,var(--dna-border) 70%,transparent));box-shadow:inset 0 2px 14px rgba(0,0,0,.28)}
.kn-e.kn-arch-stage[data-plaque=brass]{border-radius:10px;border-color:color-mix(in srgb,var(--dna-brass-accent,#b8893a) 60%,transparent);
background-image:repeating-linear-gradient(90deg,rgba(255,255,255,.025) 0 1px,transparent 1px 3px),
linear-gradient(135deg,color-mix(in srgb,var(--dna-brass-accent,#b8893a) 16%,var(--dna-surface)),var(--dna-surface) 62%);
background-size:auto;background-repeat:repeat;box-shadow:inset 0 1px 0 rgba(255,255,255,.16),0 4px 14px rgba(0,0,0,.18)}
.kn-e-bespoke-3d__cap{display:flex;gap:8px;align-items:flex-end;margin:0;font-family:var(--dna-font-prose,serif);font-style:italic;color:var(--dna-muted)}
.kn-e-bespoke-3d__flame,.kn-e-bespoke-3d__lighter{flex:none;display:block}
.kn-e-bespoke-3d__flame g,.kn-e-bespoke-3d__flame-g{transform-origin:22px 24px;animation:kn-e-b3d-flame 1.4s ease-in-out infinite alternate}
.kn-e-bespoke-3d__zippo-lite{display:inline-block;animation:kn-e-b3d-ignite .45s var(--dna-ease,ease-out) both}
@keyframes kn-e-b3d-ignite{from{transform:translateY(8px) scale(.94);opacity:0}to{transform:none;opacity:1}}
@keyframes kn-e-b3d-flame{from{transform:scale(1,1)}to{transform:scale(.92,1.08)}}
.kn-e-bespoke-3d__go{margin-top:10px;padding:6px 16px;background:transparent;color:var(--kn-e-accent);
border:var(--dna-stroke,1px) solid var(--kn-e-accent);border-radius:999px;letter-spacing:.06em}
.kn-e-bespoke-3d__go[hidden]{display:none}
.kn-e-bespoke-3d__faces{display:flex;gap:12px;justify-content:center;align-items:center;margin-top:12px;transition:opacity var(--dna-dur,320ms) var(--dna-ease,ease)}
.kn-e-bespoke-3d:not([data-state=done]) .kn-e-bespoke-3d__faces{opacity:.85}
.kn-e-bespoke-3d[data-state=rolling] .kn-e-bespoke-3d__faces{opacity:0}
.kn-e-bespoke-3d__faces:empty{display:none}
.kn-e-bespoke-3d__result{margin:10px 0 0;font-family:var(--dna-font-diegetic,monospace);color:var(--dna-ink);
letter-spacing:.04em;opacity:0;transition:opacity var(--dna-dur,320ms) var(--dna-ease,ease)}
.kn-e-bespoke-3d__vals{white-space:nowrap}
.kn-e-bespoke-3d__tail{white-space:nowrap}
.kn-e-bespoke-3d{min-height:110px}
.kn-e-bespoke-3d__line .kn-e-bespoke-3d__vals{display:inline-block;padding:0 8px;border:1px solid var(--kn-e-accent);
border-radius:999px;font-variant-numeric:tabular-nums}
.kn-e-bespoke-3d__sub{display:block;margin-top:4px;font-family:var(--dna-font-prose,serif);font-style:italic;font-size:.9em;color:var(--dna-muted)}
.kn-e-bespoke-3d[data-state=done] .kn-e-bespoke-3d__result{opacity:1}
.kn-e-bespoke-3d__tray{display:flex;gap:12px;justify-content:center;min-height:0;margin-top:10px}
.kn-e-bespoke-3d__tray:empty{display:none}
.kn-e-bespoke-3d__die{display:block;width:44px;height:44px;filter:drop-shadow(0 3px 5px rgba(0,0,0,.35));
animation:kn-e-b3d-tumble .55s var(--dna-ease,ease-out) both}
.kn-e-bespoke-3d__die svg{display:block}
.kn-e-bespoke-3d__canvas{width:132px;height:132px}
@keyframes kn-e-b3d-tumble{0%{transform:translate(-60px,-24px) rotate(-200deg);opacity:0}
60%{transform:translate(6px,4px) rotate(14deg);opacity:1}100%{transform:none}}`;
