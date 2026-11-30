// Scoped CSS for telemetry-meter. Colours come from DNA tokens; `--kn-e-meter` flips to warn.
export const CSS = `
.kn-e-telemetry-meter{--kn-e-meter:var(--kn-e-accent)}
.kn-e-telemetry-meter[data-over=true]{--kn-e-meter:var(--dna-warn,#f6ad55)}
.kn-e-telemetry-meter__head{display:flex;align-items:center;gap:8px;font-size:.8em;letter-spacing:.08em;text-transform:uppercase;color:var(--dna-muted,#b4b4b4)}
.kn-e-telemetry-meter__name{flex:1;min-width:0}
.kn-e-telemetry-meter__badge{border-radius:999px;padding:1px 9px;font-weight:700;letter-spacing:.1em;background:var(--dna-accent-soft);color:var(--kn-e-accent);border:1px solid var(--kn-e-accent)}
.kn-e-telemetry-meter__badge[data-over=true]{background:var(--dna-warn,#f6ad55);color:var(--dna-bg,#000);border-color:var(--dna-warn,#f6ad55)}
.kn-e-telemetry-meter__segs{display:grid;gap:8px}
.kn-e-telemetry-meter__seg-head{display:flex;justify-content:space-between;margin-bottom:3px}
.kn-e-telemetry-meter__seg{position:relative;display:grid;grid-template-columns:repeat(16,1fr);gap:2px;height:11px}
.kn-e-telemetry-meter__cell{background:var(--dna-border,#444);opacity:.55;border-radius:1px;transition:background-color .2s linear,opacity .2s linear}
.kn-e-telemetry-meter__cell.is-on{opacity:1;background:var(--kn-e-accent)}
.kn-e-telemetry-meter__seg-row[data-main=true] .kn-e-telemetry-meter__cell.is-on{background:var(--kn-e-meter)}
.kn-e-telemetry-meter__tick{position:absolute;top:-3px;bottom:-3px;width:2px;margin-left:-1px;background:var(--dna-ink);pointer-events:none}
.kn-e-telemetry-meter--ekg .kn-e-telemetry-meter__svg{border-radius:8px;background-color:var(--dna-bg,#000);
background-image:linear-gradient(var(--dna-rule,rgba(255,255,255,.08)) 1px,transparent 1px),linear-gradient(90deg,var(--dna-rule,rgba(255,255,255,.08)) 1px,transparent 1px);
background-size:16px 16px;box-shadow:inset 0 3px 12px var(--dna-recessed,rgba(0,0,0,.6)),inset 0 0 0 1px var(--dna-border)}
.kn-e-telemetry-meter__phosphor{fill:var(--kn-e-meter);filter:drop-shadow(0 0 3px var(--kn-e-meter))}
[data-tier=reduced] .kn-e-telemetry-meter__phosphor{display:none}
.kn-e-telemetry-meter__readout{display:flex;align-items:baseline;gap:6px;margin:2px 0 8px;color:var(--kn-e-meter)}
.kn-e-telemetry-meter__num{font-family:var(--dna-font-display,monospace);font-size:2.2em;line-height:1.1;font-variant-numeric:tabular-nums}
.kn-e-telemetry-meter__unit{font-size:.85em;color:var(--dna-muted,#b4b4b4)}
.kn-e-telemetry-meter__svg{display:block;width:100%;height:auto;overflow:hidden}
.kn-e-telemetry-meter--countdown .kn-e-telemetry-meter__svg,.kn-e-telemetry-meter--radar .kn-e-telemetry-meter__svg,.kn-e-telemetry-meter--compass .kn-e-telemetry-meter__svg{max-width:180px;margin:0 auto}
.kn-e-telemetry-meter__track,.kn-e-telemetry-meter__grid{fill:none;stroke:var(--dna-border,#444);stroke-width:1}
.kn-e-telemetry-meter__seg-head .kn-e-telemetry-meter__t{font-size:.78em;color:var(--dna-muted);font-variant-numeric:tabular-nums}
.kn-e-telemetry-meter__t{font:8px var(--dna-font-diegetic,monospace);fill:var(--dna-muted,#b4b4b4)}
.kn-e-telemetry-meter__t.is-n{font-size:7px}
.kn-e-telemetry-meter__arc{fill:none;stroke:var(--kn-e-meter);stroke-width:5;stroke-linecap:round;stroke-dasharray:100;stroke-dashoffset:100}
.kn-e-telemetry-meter__line{fill:none;stroke:var(--kn-e-meter);stroke-width:1.6;stroke-linejoin:round;vector-effect:non-scaling-stroke;transform:scaleY(.04);transform-origin:0 30px}
.kn-e-telemetry-meter__needle{fill:var(--kn-e-meter);transform-origin:50px 50px}
.kn-e-telemetry-meter__sweep{fill:var(--kn-e-accent);opacity:.28}
.kn-e-telemetry-meter__range{fill:none;stroke:var(--kn-e-meter);stroke-width:1.5;stroke-dasharray:3 2;vector-effect:non-scaling-stroke;transform-origin:50px 50px;transform:scale(0)}
.kn-e-telemetry-meter__blip{fill:var(--kn-e-meter)}
[data-tier=lite] .kn-e-telemetry-meter__line,[data-tier=lite] .kn-e-telemetry-meter__needle,[data-tier=lite] .kn-e-telemetry-meter__range{transition:transform calc(var(--dna-dur,240ms)*2) var(--dna-ease,ease-out)}
[data-tier=lite] .kn-e-telemetry-meter__arc{transition:stroke-dashoffset calc(var(--dna-dur,240ms)*2) var(--dna-ease,ease-out)}
/* 07B dial: brass bezel from DNA tokens, needle sweep on high, ease on lite, static on reduced. */
.kn-e-telemetry-meter--dial .kn-e-telemetry-meter__svg{max-width:240px;margin:0 auto}
.kn-e-telemetry-meter__dial-bezel{fill:none;stroke:var(--dna-brass-accent,var(--dna-border-strong));stroke-width:3;stroke-linecap:round}
.kn-e-telemetry-meter__dial-rim{fill:none;stroke:var(--dna-border-strong);stroke-width:1}
.kn-e-telemetry-meter__dial-face{fill:var(--dna-surface-alt,var(--dna-bg));stroke:none}
.kn-e-telemetry-meter__dial-tick{stroke:var(--dna-ink);stroke-width:1;opacity:.75}
.kn-e-telemetry-meter__dial-warn{stroke:var(--dna-warn,#f6ad55);stroke-width:2.4;stroke-linecap:round}
.kn-e-telemetry-meter__dial-needle{stroke:var(--kn-e-meter);stroke-width:1.8;stroke-linecap:round}
.kn-e-telemetry-meter__dial-hub{fill:var(--dna-brass-accent,var(--dna-border-strong));stroke:var(--dna-border-strong);stroke-width:.8}
[data-tier=lite] .kn-e-telemetry-meter__dial-needle{transition:transform calc(var(--dna-dur,240ms)*2) var(--dna-ease,ease-out)}
`;
