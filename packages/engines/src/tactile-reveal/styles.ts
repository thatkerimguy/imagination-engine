// Scoped CSS for tactile-reveal. Tokens only; motion is transform/opacity and tier-gated.
export const CSS = `
.kn-e-tactile-reveal{text-align:center}
.kn-e-tactile-reveal__prompt{margin:0 0 12px;font-family:var(--dna-font-prose,serif);color:var(--dna-ink,#e6e6e6)}
.kn-e-tactile-reveal__btn{position:relative;display:flex;flex-direction:column;align-items:center;gap:8px;width:100%;padding:12px;
background:transparent;border:var(--dna-stroke,1px) solid var(--dna-border,currentColor);border-radius:var(--dna-radius,10px);
user-select:none;-webkit-user-select:none;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
.kn-e-tactile-reveal__stage{position:relative;width:100%;min-height:96px;display:flex;align-items:center;justify-content:center;overflow:hidden;border-radius:var(--dna-radius,10px)}
.kn-e-tactile-reveal__svg{display:block;width:100%;max-width:120px;height:auto}
.kn-e-tactile-reveal__hint{font-size:.85em;color:var(--dna-muted,#b4b4b4)}
.kn-e-tactile-reveal__half{fill:color-mix(in srgb,var(--dna-accent) 78%,var(--kn-e-accent));transform-origin:50px 50px}
.kn-e-tactile-reveal--wax-seal .kn-e-tactile-reveal__stage,.kn-e-tactile-reveal.has-seal .kn-e-tactile-reveal__stage{display:block;height:120px;max-width:360px;overflow:visible;border-radius:2px}
.kn-e-tactile-reveal.has-seal .kn-e-tactile-reveal__cover{opacity:.68}
.kn-e-tactile-reveal__env{position:absolute;inset:0;width:100%;max-width:none;height:100%}
.kn-e-tactile-reveal__paper{fill:var(--dna-paper-bg,var(--dna-surface-alt))}
.kn-e-tactile-reveal__flap{fill:var(--dna-paper-edge,var(--dna-surface));stroke:var(--dna-border-strong);stroke-width:1}
.kn-e-tactile-reveal__crease{stroke:var(--dna-paper-line,var(--dna-border));stroke-width:1;opacity:.6}
.kn-e-tactile-reveal__wax{position:absolute;left:50%;top:71.7%;width:64px;max-width:none;transform:translate(-50%,-50%);filter:drop-shadow(0 2px 2px rgb(0 0 0/.38)) drop-shadow(0 6px 10px rgb(0 0 0/.22))}
.kn-e-tactile-reveal__gem{fill:var(--dna-paper-bg,#fff);fill-opacity:.7;stroke:none}
.kn-e-tactile-reveal__ring{transition:opacity .2s linear}
.is-open .kn-e-tactile-reveal__ring{opacity:0}
.kn-e-tactile-reveal__rim,.kn-e-tactile-reveal__track,.kn-e-tactile-reveal__print{fill:none;stroke:var(--dna-border,currentColor);stroke-width:2}
.kn-e-tactile-reveal__print{stroke:var(--dna-muted,#b4b4b4);stroke-linecap:round}
.kn-e-tactile-reveal__rim{stroke:var(--dna-paper-bg,#fff);stroke-width:2.2;opacity:.45}
.kn-e-tactile-reveal__bar{fill:none;stroke:var(--kn-e-accent);stroke-width:4;stroke-linecap:round;stroke-dasharray:100;stroke-dashoffset:calc(100 * (1 - var(--p,0)))}
.is-open .kn-e-tactile-reveal__bar{stroke-dashoffset:0}
.kn-e-tactile-reveal--biometric-hold .kn-e-tactile-reveal__stage{width:100px;height:100px;min-height:100px;border-radius:50%;background:var(--dna-bg,#000);
box-shadow:inset 0 4px 14px var(--dna-recessed,rgba(0,0,0,.6)),inset 0 0 0 1px var(--dna-border)}
.kn-e-tactile-reveal--biometric-hold .kn-e-tactile-reveal__svg{position:absolute;inset:0;width:100%;max-width:none}
.kn-e-tactile-reveal__print{stroke-width:1.6}
.kn-e-tactile-reveal__laser{position:absolute;left:8%;right:8%;top:0;height:2px;background:var(--kn-e-accent);box-shadow:0 0 6px var(--kn-e-accent);opacity:0}
[data-tier=high]:not(.is-open) .kn-e-tactile-reveal__laser{opacity:.85;animation:kn-tr-laser 1.8s ease-in-out infinite alternate}
@keyframes kn-tr-laser{from{transform:translateY(8px)}to{transform:translateY(90px)}}
.kn-e-tactile-reveal__peek{font-family:var(--dna-font-display,serif);font-size:2em;color:var(--dna-muted,#b4b4b4)}
.kn-e-tactile-reveal__cover{position:absolute;inset:0;pointer-events:none}
.kn-e-tactile-reveal__cover canvas{display:block;width:100%;height:100%}
.kn-e-tactile-reveal__cover[data-canvas]{background:none!important;backdrop-filter:none!important}
.kn-e-tactile-reveal--scratch-off .kn-e-tactile-reveal__cover{background:repeating-linear-gradient(45deg,var(--dna-surface-alt,#2a2d33) 0 6px,var(--dna-border,#444) 6px 7px)}
.kn-e-tactile-reveal--fog-wipe .kn-e-tactile-reveal__cover{background:color-mix(in srgb,var(--dna-surface-alt,#2a2d33) 82%,transparent);backdrop-filter:blur(8px)}
.kn-e-tactile-reveal__region{margin-top:14px;text-align:left;font-family:var(--dna-font-prose,serif)}
.is-open .kn-e-tactile-reveal__btn{border-color:transparent;padding:0;min-height:0;pointer-events:none}
.is-open .kn-e-tactile-reveal__hint{display:none}
.is-open .kn-e-tactile-reveal__region{margin-top:6px}
[data-tier=high].is-open .kn-e-tactile-reveal__region{animation:kn-tr-reveal .35s var(--dna-ease,ease-out) .12s both}
@keyframes kn-tr-reveal{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
.kn-e-tactile-reveal__title{margin:0 0 6px;font-family:var(--dna-font-display,serif);font-size:1.15em;color:var(--kn-e-accent)}
.kn-e-tactile-reveal__region p{margin:.4em 0}
.kn-e-tactile-reveal__region[hidden]{display:none}
.is-open .kn-e-tactile-reveal__half-l{transform:translate(-18px,6px) rotate(-14deg);opacity:0}
.is-open .kn-e-tactile-reveal__half-r{transform:translate(18px,6px) rotate(14deg);opacity:0}
.is-open .kn-e-tactile-reveal__cover{opacity:0!important}
[data-tier=lite].is-open .kn-e-tactile-reveal__stage,[data-tier=reduced].is-open .kn-e-tactile-reveal__stage{display:none}
[data-tier=high] .kn-e-tactile-reveal__half{transition:transform calc(var(--dna-dur,240ms)*2) var(--dna-ease,ease-out),opacity calc(var(--dna-dur,240ms)*2) var(--dna-ease,ease-out)}
[data-tier=high] .kn-e-tactile-reveal__bar{transition:stroke-dashoffset 90ms ease-out}
[data-tier=high].is-holding .kn-e-tactile-reveal__bar{transition:none}
[data-tier=high] .kn-e-tactile-reveal__cover{transition:opacity var(--dna-dur,240ms) var(--dna-ease,ease-out)}
[data-tier=high].is-cue .kn-e-tactile-reveal__btn{animation:kn-tr-cue 600ms ease-in-out 1}
@keyframes kn-tr-cue{0%,100%{transform:scale(1)}50%{transform:scale(1.03)}}
/* 07B seals: tokens only. */
.kn-e-tactile-reveal__string{fill:none;stroke:var(--dna-muted);stroke-width:2.4;stroke-linecap:round}
.kn-e-tactile-reveal__button{fill:var(--dna-paper-bg,var(--dna-surface-alt));stroke:var(--dna-border-strong);stroke-width:2}
.kn-e-tactile-reveal__clasp-manila-string .kn-e-tactile-reveal__half{fill:none}
.kn-e-tactile-reveal__tabline{fill:var(--dna-paper-edge,var(--dna-surface));stroke:var(--dna-border-strong);stroke-width:1}
.kn-e-tactile-reveal__vellum{fill:color-mix(in srgb,var(--dna-paper-bg,var(--dna-surface-alt)) 52%,transparent);stroke:var(--dna-border);stroke-width:1}
.kn-e-tactile-reveal__deckle{fill:none;stroke:var(--dna-border);stroke-width:.8;stroke-dasharray:3 3}
.kn-e-tactile-reveal__petal{fill:var(--kn-e-accent);fill-opacity:.8;stroke:var(--dna-border-strong);stroke-width:.8}
.kn-e-tactile-reveal__pistil{fill:var(--dna-paper-bg,var(--dna-surface));stroke:var(--dna-border-strong);stroke-width:1.2}
.kn-e-tactile-reveal__stem{fill:none;stroke:var(--dna-muted);stroke-width:2;stroke-linecap:round}
.kn-e-tactile-reveal__clasp-pressed-vellum .kn-e-tactile-reveal__half{fill:none}
.kn-e-tactile-reveal__weave{stroke:var(--dna-border);stroke-width:.7;fill:none;opacity:.55}
.kn-e-tactile-reveal__linen-weave,.kn-e-tactile-reveal__flap-weave{pointer-events:none}
.kn-e-tactile-reveal__linen-flap{fill:var(--dna-paper-edge,var(--dna-surface));stroke:var(--dna-border-strong);stroke-width:1.2}
.kn-e-tactile-reveal__tab{fill:var(--dna-surface-alt);stroke:var(--dna-border-strong);stroke-width:1.6}
.kn-e-tactile-reveal__clasp-linen-flap .kn-e-tactile-reveal__gem{fill:var(--kn-e-accent);fill-opacity:1}
.kn-e-tactile-reveal__clasp-linen-flap .kn-e-tactile-reveal__half{fill:none}
.kn-e-tactile-reveal[data-tier=lite] .kn-e-tactile-reveal__half{transition:opacity .16s linear}
`;
