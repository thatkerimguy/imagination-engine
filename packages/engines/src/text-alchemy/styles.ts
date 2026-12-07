// text-alchemy CSS: tokens only. Four modes, one text surface, small native controls.
export const CSS = `
.kn-e-text-alchemy__text{margin:0;font-family:var(--dna-font-prose,serif);font-size:1.05em;line-height:1.6;
color:var(--dna-ink)}
.kn-ink-morph{transition:opacity .2s var(--dna-ease,ease),filter .2s var(--dna-ease,ease)}
.kn-ink-morph[data-fade=out]{opacity:0;filter:blur(3px)}
.kn-gaslight-rail{border-left:2px solid var(--kn-e-accent);padding-left:12px}
.kn-e-text-alchemy__ctl{margin-top:.6em;display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:flex-end}
.kn-e-text-alchemy__btn{background:transparent;border:var(--dna-stroke,1px) solid var(--kn-e-accent);
border-radius:999px;padding:4px 14px;font-family:var(--dna-font-diegetic,monospace);font-size:.76em;letter-spacing:.08em;text-transform:uppercase;color:var(--kn-e-accent)}
.kn-e-text-alchemy__btn[hidden]{display:none}
.kn-e-text-alchemy__btn[aria-pressed=true]{background:color-mix(in srgb,var(--kn-e-accent) 20%,transparent)}
.kn-e-text-alchemy__hint{margin:.5em 0 0;font-size:.8em;color:var(--dna-muted)}
.kn-e-text-alchemy__stack{display:grid;position:relative;touch-action:manipulation;user-select:none;-webkit-user-select:none}
.kn-e-text-alchemy__stack>.kn-e-text-alchemy__text,.kn-e-text-alchemy__ghost{grid-area:1/1}
.kn-e-text-alchemy__ghost{margin:0;padding:3px 0 0 6px;font-family:var(--dna-font-prose,serif);
font-size:1.05em;line-height:1.6;font-style:italic;color:var(--kn-e-accent);opacity:0;pointer-events:none;
transition:opacity .4s var(--dna-ease,ease)}
.kn-e-text-alchemy[data-ghost=on] .kn-e-text-alchemy__ghost{opacity:.85}
.kn-e-text-alchemy--whisper .kn-e-text-alchemy__text{color:var(--dna-muted)}
.kn-e .kn-e-text-alchemy__bar{display:inline;box-decoration-break:clone;-webkit-box-decoration-break:clone;
padding:.05em .32em;margin:0 .08em;border:0;border-radius:2px;line-height:inherit;vertical-align:baseline;
font:inherit;color:transparent!important;background-color:var(--dna-redact-bg,#060606);user-select:none;-webkit-user-select:none;
background-image:var(--dna-redact-hatch,none);box-shadow:inset 0 0 0 1px var(--dna-redact-border,color-mix(in srgb,var(--dna-ink) 28%,transparent));cursor:pointer;
transition:background .35s var(--dna-ease,ease),color .35s var(--dna-ease,ease)}
.kn-e .kn-e-text-alchemy__bar:focus-visible{outline:2px solid var(--kn-e-accent);outline-offset:1px}
.kn-e .kn-e-text-alchemy__bar[aria-pressed=true]{color:var(--dna-ink)!important;background-image:none;box-shadow:none;background-color:color-mix(in srgb,var(--kn-e-accent) 18%,transparent);cursor:default;user-select:text;-webkit-user-select:text}
.kn-e-text-alchemy__rev{background:color-mix(in srgb,var(--kn-e-accent) 18%,transparent);padding:0 2px}
.kn-e.kn-e-text-alchemy--cipher{padding:14px 16px;border:1px solid var(--dna-border-strong);outline:1px solid var(--dna-border);outline-offset:-6px;border-radius:2px;background:color-mix(in srgb,var(--dna-surface) 88%,transparent)}
.kn-e-text-alchemy--cipher .kn-gaslight-rail{border-left:0;padding-left:0}
.kn-e-text-alchemy__runes{display:block;max-width:100%;height:16px;margin:0 0 .5em;stroke:var(--kn-e-accent);stroke-width:1.3;opacity:.8}
.kn-e-text-alchemy--cipher .kn-e-text-alchemy__text{font-family:var(--dna-font-diegetic,monospace);letter-spacing:.06em}
.kn-e-text-alchemy--redact{border-style:double;border-width:3px}
.kn-e-text-alchemy__exhibit{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:.7em;padding-top:.5em;border-top:1px solid var(--dna-border);font-size:.8em;color:var(--dna-muted);font-variant-numeric:tabular-nums}
`;
