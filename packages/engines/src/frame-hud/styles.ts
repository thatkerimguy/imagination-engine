// frame-hud CSS: tokens only (--dna-*, --kn-e-accent). One transform sweep + staggered fades.
export const CSS = `
.kn-e-frame-hud__hdr{display:flex;align-items:center;gap:8px;margin:-16px -18px 10px;padding:8px 22px;
background:var(--dna-accent-soft);border-bottom:1px solid var(--dna-border);font-size:.78em;letter-spacing:.14em;text-transform:uppercase;color:var(--kn-e-accent)}
.kn-e-frame-hud__htxt{flex:1;min-width:0}
.kn-e-frame-hud__badgerow{margin:0 0 .6em;display:flex;justify-content:center;font-size:.78em;letter-spacing:.14em;text-transform:uppercase}
.kn-e-frame-hud__badge{flex:none;white-space:nowrap;border-radius:999px;background:var(--kn-e-accent);color:var(--dna-bg,#000);padding:1px 9px;font-weight:700;letter-spacing:.08em}
.kn-e-frame-hud__title{margin:.5em 0 .4em;font-size:1.15em;font-weight:700;line-height:1.25;color:var(--dna-ink);font-family:var(--dna-font-display,inherit)}
.kn-e-frame-hud__lines{list-style:none;margin:0;padding:0;display:grid;gap:.3em}
.kn-e-frame-hud__line{color:var(--dna-ink);border-left:2px solid var(--kn-e-accent);padding-left:8px;font-variant-numeric:tabular-nums;transition:opacity .3s var(--dna-ease,ease);transition-delay:var(--d,0ms)}
.kn-e-frame-hud__kv{display:flex;align-items:baseline;gap:6px}
.kn-e-frame-hud__k{color:var(--dna-muted);flex:1 1 auto;min-width:0}
.kn-e-frame-hud__v{flex:0 0 auto;text-align:right;font-variant-numeric:tabular-nums;font-weight:600}
.kn-e-frame-hud__ftr{margin:.7em 0 0;font-size:.82em;color:var(--dna-muted)}
.kn-e-frame-hud__sweep{position:absolute;inset:0;overflow:hidden;border-radius:inherit;pointer-events:none;z-index:2}
.kn-e-frame-hud__sheen{position:absolute;left:0;right:0;top:0;height:40%;opacity:0;transform:translateY(-110%);
background:linear-gradient(to bottom,transparent,color-mix(in srgb,var(--kn-e-accent) 22%,transparent),transparent)}
.kn-e-frame-hud[data-tier=high][data-state=playing] .kn-e-frame-hud__sheen{opacity:1;animation:kn-fh-sweep .8s var(--dna-ease,ease) both}
@keyframes kn-fh-sweep{from{transform:translateY(-110%)}to{transform:translateY(300%)}}
.kn-e-frame-hud[data-paused] *{animation-play-state:paused!important}
.kn-e-frame-hud[data-state=idle]:not([data-tier=reduced]) .kn-e-frame-hud__line{opacity:0}
.kn-e-frame-hud[data-tier=lite] .kn-e-frame-hud__line{transition-duration:.25s;transition-delay:0ms}
.kn-e-frame-hud__ftr:empty,.kn-e-frame-hud__badge:empty{display:none}
.kn-e-frame-hud--system .kn-e-frame-hud__line::before,.kn-e-frame-hud--terminal .kn-e-frame-hud__line::before{
content:'> ';color:var(--kn-e-accent)}
.kn-e-frame-hud--terminal .kn-e-frame-hud__line::before{content:'$ '}
.kn-e-frame-hud--terminal .kn-e-frame-hud__hdr{justify-content:flex-start;text-transform:none;letter-spacing:.02em;
border-bottom:var(--dna-stroke,1px) solid var(--kn-e-accent);padding-bottom:6px}
.kn-e-frame-hud--bounty{text-align:center}
.kn-e-frame-hud--bounty .kn-e-frame-hud__hdr{justify-content:center;flex-direction:column;font-size:.9em}
.kn-e-frame-hud--bounty .kn-e-frame-hud__hdr::before{content:'\\25C6';font-size:1.6em}
.kn-e-frame-hud--bounty .kn-e-frame-hud__ftr{background:color-mix(in srgb,var(--kn-e-accent) 22%,transparent);
color:var(--dna-ink);padding:8px;border-radius:var(--dna-radius,6px);font-weight:700;font-size:1em}
.kn-e-frame-hud--tarot{max-width:20em;min-height:24em;margin-inline:auto;text-align:center;display:flex}
.kn-e-frame-hud--tarot .kn-e-body{display:flex;flex-direction:column;align-items:center;justify-content:space-between;width:100%}
.kn-e-frame-hud--tarot .kn-e-frame-hud__hdr{flex-direction:column;justify-content:center}
.kn-e-frame-hud--tarot .kn-e-frame-hud__badge{min-width:2.6em;font-size:.85em;padding:2px 12px;letter-spacing:.14em}
.kn-e-frame-hud--bounty .kn-e-frame-hud__title{text-align:center}
.kn-e-frame-hud--tarot .kn-e-frame-hud__title{font-family:var(--dna-font-display,serif);font-size:1.4em;text-align:center}
/* Centred reward cards: hairline dividers between stat lines instead of a detached left rail. */
.kn-e-frame-hud[data-layout=bounty] .kn-e-frame-hud__line,.kn-e-frame-hud[data-layout=tarot] .kn-e-frame-hud__line{
border-left:none;padding-left:0;text-align:center;padding-block:5px;border-top:1px solid var(--dna-rule)}
.kn-e-frame-hud[data-layout=bounty] .kn-e-frame-hud__line:first-child,.kn-e-frame-hud[data-layout=tarot] .kn-e-frame-hud__line:first-child{border-top:none}
.kn-e-frame-hud[data-layout=bounty] .kn-status-dot,.kn-e-frame-hud[data-layout=tarot] .kn-status-dot{display:none}
.kn-e-frame-hud--decree{font-family:var(--dna-font-prose,serif);padding:22px 24px;
outline:1px solid var(--dna-border-strong);outline-offset:-7px;box-shadow:inset 0 0 0 5px var(--dna-paper-bg,var(--dna-surface)),inset 0 0 0 6px var(--dna-border),0 6px 20px rgba(0,0,0,.16)}
.kn-e-frame-hud--decree .kn-e-frame-hud__hdr{margin:0 0 8px;padding:0;background:none;border:0;justify-content:center;
font-family:var(--dna-font-display,serif);text-transform:none;letter-spacing:.06em}
.kn-e-frame-hud--decree .kn-e-frame-hud__badge{background:none;color:var(--kn-e-accent);border:1px solid var(--kn-e-accent);border-radius:2px}
.kn-e-frame-hud--decree .kn-e-frame-hud__title{font-size:1.4em;text-align:center;margin:.2em 0}
.kn-e-frame-hud__div{display:block;width:60%;max-width:200px;height:14px;margin:6px auto 10px}
.kn-e-frame-hud--decree .kn-e-frame-hud__line{border-left:0;padding-left:0;margin-bottom:.45em}
/* Drop caps belong ONLY on classical serif parchment decrees, never diegetic HUD rows. */
.kn-e-frame-hud[data-archetype=artifact][data-layout=decree] .kn-e-frame-hud__line:first-child::first-letter{float:left;font-family:var(--dna-font-display,serif);font-size:2.15em;line-height:.85;padding:2px 6px 0 0;color:var(--kn-e-accent)}
.kn-e-frame-hud--decree .kn-e-frame-hud__ftr{display:flex;align-items:center;justify-content:flex-end;gap:6px;font-style:italic;color:var(--kn-e-accent)}
.kn-e-frame-hud__seal{width:16px;height:16px;flex:none}
/* 07B multi-view: tab bar + tap-to-inspect rows. */
.kn-e-frame-hud__tabs{display:flex;flex-wrap:wrap;gap:4px;margin:.2em 0 .6em;border-bottom:1px solid var(--dna-border)}
.kn-e-frame-hud__tab,.kn-e-frame-hud__action{min-height:44px;min-width:44px;padding:0 12px;font:inherit;font-size:.85em;color:var(--dna-ink);background:none;border:0;cursor:pointer}
.kn-e-frame-hud__tab{border-bottom:2px solid transparent;letter-spacing:.06em;text-transform:uppercase}
.kn-e-frame-hud__tab[aria-selected=true]{border-bottom-color:var(--kn-e-accent);color:var(--kn-e-accent);font-weight:700}
.kn-e-frame-hud__actions{display:grid;gap:4px;margin-top:.6em}
.kn-e-frame-hud__act{border:1px solid var(--dna-border);border-radius:var(--dna-radius,6px);overflow:hidden}
.kn-e-frame-hud__action{width:100%;text-align:left;display:flex;align-items:center;justify-content:space-between;gap:8px}
.kn-e-frame-hud__action::after{content:'+';color:var(--kn-e-accent);font-weight:700}
.kn-e-frame-hud__action[aria-expanded=true]::after{content:'-'}
.kn-e-frame-hud__reveal{margin:0;padding:6px 12px 10px;color:var(--dna-muted);border-top:1px solid var(--dna-rule)}
.kn-e-frame-hud__reveal[hidden]{display:none}
.kn-e-frame-hud__tab:focus-visible,.kn-e-frame-hud__action:focus-visible{outline:2px solid var(--kn-e-accent);outline-offset:-2px}
`;
