// artifact-doc CSS: tokens only. The surface tile comes from the frame; layouts add structure.
export const CSS = `
.kn-e-artifact-doc{font-family:var(--dna-font-prose,serif)}
.kn-e-artifact-doc__top{display:flex;flex-wrap:wrap;gap:6px 14px;justify-content:space-between;align-items:baseline}
.kn-e-artifact-doc__ref{font-family:var(--dna-font-diegetic,monospace);font-size:.78em;letter-spacing:.12em;color:var(--dna-muted)}
.kn-e-artifact-doc__heading{margin:.4em 0;font-family:var(--dna-font-display,serif);font-size:1.25em;line-height:1.25;color:var(--dna-ink)}
.kn-e-artifact-doc__meta{display:flex;flex-wrap:wrap;gap:4px 16px;margin:.5em 0;font-family:var(--dna-font-diegetic,monospace);
font-size:.8em;color:var(--dna-muted)}
.kn-e-artifact-doc__paras{min-width:0;letter-spacing:normal}
.kn-e-artifact-doc__paras p{margin:0 0 .8em;color:var(--dna-ink)}
.kn-e-artifact-doc__sig{margin:.8em 0 0;font-style:italic;color:var(--dna-ink);text-align:right}
.kn-e-artifact-doc__head{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px 10px;align-items:start}
.kn-e-artifact-doc__head--nostamp{grid-template-columns:minmax(0,1fr)}
.kn-e-artifact-doc__top{min-width:0}
.kn-e-artifact-doc__heading{min-width:0;overflow-wrap:break-word;hyphens:manual}
.kn-e-artifact-doc__stamp{position:static;justify-self:end;align-self:start;margin-top:2px;padding:2px;text-align:center;white-space:nowrap;
border:1.5px solid var(--kn-e-accent);border-radius:3px;color:var(--kn-e-accent);line-height:1.15;
opacity:.85;pointer-events:none;transform-origin:center;transform:rotate(-6deg) scale(1);transition:transform .35s var(--dna-ease,ease),opacity .35s var(--dna-ease,ease)}
.kn-e-artifact-doc__stamp-in{display:block;padding:1px 9px;border:1px solid var(--kn-e-accent);border-radius:2px;
font-family:var(--dna-font-diegetic,monospace);font-weight:700;letter-spacing:.12em;text-transform:uppercase;font-size:.68rem}
.kn-e-artifact-doc[data-state=idle]:not([data-tier=reduced]) .kn-e-artifact-doc__stamp{opacity:0;transform:rotate(-6deg) scale(1.4)}
.kn-e-artifact-doc[data-tier=lite] .kn-e-artifact-doc__stamp{transition:opacity .25s linear;transform:rotate(-6deg)}
.kn-e-artifact-doc--dossier{padding:0;border:none;background:transparent;background-image:none;box-shadow:none}
.kn-e-artifact-doc__tab{display:inline-flex;align-items:center;gap:6px;height:26px;padding:0 12px;margin-bottom:-1px;position:relative;z-index:2;
border:1px solid var(--dna-border-strong);border-bottom:none;border-radius:4px 10px 0 0;background:var(--dna-paper-bg,var(--dna-surface-alt));
font-family:var(--dna-font-diegetic,monospace);font-size:.7em;letter-spacing:.12em;color:var(--dna-ink);max-width:70%;overflow:hidden;white-space:nowrap}
.kn-e-artifact-doc__sheet{position:relative;z-index:1;padding:18px;border:1px solid var(--dna-border-strong);
border-radius:0 min(var(--dna-radius,4px),4px) min(var(--dna-radius,4px),4px) min(var(--dna-radius,4px),4px);
background-color:var(--dna-paper-bg,var(--dna-surface));background-image:var(--kn-e-tile,none);background-size:128px 128px}
.kn-e-artifact-doc__sheet>.kn-e-orn{z-index:0}
.kn-e-artifact-doc--dossier .kn-e-artifact-doc__ref{display:none}
.kn-e-artifact-doc--dossier .kn-e-artifact-doc__meta{display:grid;grid-template-columns:1fr 1fr;border-top:2px solid var(--dna-ink);
border-bottom:1px solid var(--dna-border);padding:6px 0}
@media (max-width:360px){.kn-e-artifact-doc--dossier .kn-e-artifact-doc__meta{grid-template-columns:1fr}}
.kn-e-artifact-doc--diary{padding:24px 18px 24px 40px;background-image:var(--kn-e-tile,none),repeating-linear-gradient(to bottom,
transparent 0,transparent 27px,var(--dna-paper-line,var(--dna-border)) 27px,var(--dna-paper-line,var(--dna-border)) 28px);
background-size:128px 128px,100% 28px;font-style:italic;line-height:28px;margin-block:2.2em}
.kn-e-artifact-doc--diary::after{content:'';position:absolute;top:0;bottom:0;left:26px;width:1px;background:var(--dna-paper-margin,var(--dna-accent));pointer-events:none}
.kn-e-artifact-doc__deckle-top,.kn-e-artifact-doc__deckle-bot{position:absolute;left:0;width:100%;height:11px;display:block}
.kn-e-artifact-doc__deckle-top{top:-10px}.kn-e-artifact-doc__deckle-bot{bottom:-10px}
.kn-e-artifact-doc--diary .kn-e-artifact-doc__heading,.kn-e-artifact-doc--diary .kn-e-artifact-doc__paras p{line-height:28px;margin:0}
.kn-e-artifact-doc--diary .kn-e-artifact-doc__paras p+p{margin-top:28px}
.kn-e-artifact-doc--diary .kn-e-artifact-doc__meta{font-family:var(--dna-font-prose,serif);margin:0;line-height:28px}
.kn-e-artifact-doc--diary .kn-e-artifact-doc__stamp{display:none}
.kn-e-artifact-doc--newsprint .kn-e-artifact-doc__top{border-block:calc(var(--dna-stroke,1px) * 3) double var(--dna-ink);padding:4px 0;
text-align:center;justify-content:center}
.kn-e-artifact-doc--newsprint .kn-e-artifact-doc__heading{text-align:center;font-family:var(--dna-font-display,Georgia,serif);font-size:1.5em;letter-spacing:.02em;text-transform:uppercase}
.kn-e-artifact-doc--newsprint .kn-e-artifact-doc__paras p:first-child::first-letter{float:left;font-family:var(--dna-font-display,serif);font-size:3em;line-height:.85;padding:2px 6px 0 0;font-weight:700}
.kn-e-artifact-doc--newsprint .kn-e-artifact-doc__paras{column-width:15em;column-gap:18px;text-align:justify;hyphens:auto}
.kn-e-artifact-doc--ticket .kn-e-artifact-doc__top{flex-direction:column-reverse}
.kn-e-artifact-doc--ticket .kn-e-artifact-doc__paras{border-top:2px dashed var(--dna-border,var(--dna-muted));margin-top:.8em;padding-top:.8em;position:relative}
.kn-e-artifact-doc--ticket .kn-e-artifact-doc__paras::before,.kn-e-artifact-doc--ticket .kn-e-artifact-doc__paras::after{content:'';
position:absolute;top:-9px;width:9px;height:16px;background:var(--dna-bg,var(--dna-surface));box-shadow:inset 0 0 0 1px var(--dna-border-strong)}
/* Half-circle punch notches flush with the card edge (inside the 18 px padding + 1 px border: 0 overflow). */
.kn-e-artifact-doc--ticket .kn-e-artifact-doc__paras::before{left:-19px;border-radius:0 8px 8px 0}
.kn-e-artifact-doc--ticket .kn-e-artifact-doc__paras::after{right:-19px;border-radius:8px 0 0 8px}
.kn-e-artifact-doc--ticket .kn-e-artifact-doc__ref{font-size:1em;font-weight:700;color:var(--dna-ink);white-space:nowrap}
.kn-e-artifact-doc--contract .kn-e-artifact-doc__top{border-bottom:var(--dna-stroke,1px) solid var(--dna-ink);padding-bottom:.4em}
.kn-e-artifact-doc--contract .kn-e-artifact-doc__heading{text-align:center;text-transform:uppercase;letter-spacing:.1em;font-size:1.1em}
.kn-e-artifact-doc--contract .kn-e-artifact-doc__paras p{margin:0;padding:.55em 0;border-bottom:1px solid var(--dna-paper-line,var(--dna-border))}
.kn-e-artifact-doc--contract .kn-e-artifact-doc__sig{margin-top:1.6em;border-top:var(--dna-stroke,1px) solid var(--dna-ink);
padding-top:.3em;max-width:70%;margin-left:auto}
/* 07B: multi-page pager. */
.kn-e-artifact-doc__pager{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:.6em;border-top:1px solid var(--dna-border);padding-top:4px}
.kn-e-artifact-doc__pgbtn{min-height:44px;min-width:44px;padding:0 12px;font:inherit;font-size:.85em;color:var(--dna-ink);background:none;border:1px solid var(--dna-border);border-radius:var(--dna-radius,4px);cursor:pointer}
.kn-e-artifact-doc__pgbtn:disabled{opacity:.5;cursor:default}
.kn-e-artifact-doc__pgbtn:focus-visible{outline:2px solid var(--kn-e-accent);outline-offset:2px}
.kn-e-artifact-doc__pageno{font-family:var(--dna-font-diegetic,monospace);font-size:.78em;color:var(--dna-muted);text-align:center}
.kn-e-artifact-doc__pghead{margin:0 0 .4em;font-family:var(--dna-font-display,serif);font-size:1em;color:var(--dna-ink)}
/* 07B: manifest-ledger. */
.kn-e-artifact-doc--manifest-ledger .kn-e-artifact-doc__paras{border-top:2px solid var(--dna-ink)}
.kn-e-artifact-doc--manifest-ledger .kn-e-artifact-doc__lrow{display:flex;gap:10px;padding:.4em 0;border-bottom:1px solid var(--dna-paper-line,var(--dna-border))}
.kn-e-artifact-doc__lcell{flex:1 1 0;min-width:0;overflow-wrap:anywhere;color:var(--dna-ink)}
.kn-e-artifact-doc__lnum{flex:0 0 auto;text-align:right;font-family:var(--dna-font-diegetic,monospace);font-variant-numeric:tabular-nums}
.kn-e-artifact-doc--manifest-ledger .kn-e-artifact-doc__heading{text-transform:uppercase;letter-spacing:.1em;font-size:1.05em}
/* 07B: program-folio. */
.kn-e-artifact-doc--program-folio{text-align:center;overflow:hidden}
.kn-e-artifact-doc--program-folio::after{content:'';position:absolute;top:0;bottom:0;left:50%;width:18px;margin-left:-9px;pointer-events:none;
background:linear-gradient(to right,transparent,rgba(0,0,0,.11) 50%,transparent)}
.kn-e-artifact-doc--program-folio .kn-e-artifact-doc__head{border-bottom:1px solid var(--dna-border-strong);padding-bottom:.4em}
.kn-e-artifact-doc--program-folio .kn-e-artifact-doc__top{justify-content:center}
.kn-e-artifact-doc--program-folio .kn-e-artifact-doc__heading{text-align:center;font-size:1.4em}
.kn-e-artifact-doc__fitem{margin:0;padding:.45em 0;border-bottom:1px solid var(--dna-rule,var(--dna-border));color:var(--dna-ink)}
.kn-e-artifact-doc__fitem:last-child{border-bottom:0}
.kn-e-artifact-doc--program-folio .kn-e-artifact-doc__meta{justify-content:center}
`;
