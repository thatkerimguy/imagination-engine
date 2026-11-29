// Scoped CSS for audio-stinger: an editorial centred beat divider with a hairline pulse.
export const CSS = `
.kn-e.kn-e-audio-stinger{padding:6px 0;margin:.8em 0;background:transparent;border:0}
.kn-e-audio-stinger .kn-e-body{display:flex;flex-direction:column}
.kn-e-audio-stinger__beat{order:1;display:flex;align-items:center;gap:10px;color:var(--dna-muted,#b4b4b4)}
.kn-e-audio-stinger__glyph{flex:none;max-width:40px;height:16px}
.kn-e-audio-stinger__cap{order:2;display:flex;justify-content:center;align-items:center;gap:8px;margin-top:4px;min-width:0;font-size:.85em;font-style:italic;color:var(--dna-muted,#b4b4b4)}
.kn-e-audio-stinger__ico{flex:none;display:inline-flex;color:var(--dna-muted,#b4b4b4);font-style:normal}
.kn-e-audio-stinger__hair{flex:1;height:1px;background:var(--dna-rule,var(--dna-border));overflow:hidden}
.kn-e-audio-stinger__hair i{display:block;height:100%;background:var(--kn-e-accent);transform:scaleX(0);transform-origin:50% 50%;opacity:0}
.kn-e-audio-stinger.is-pulse[data-tier=high] .kn-e-audio-stinger__hair i{animation:kn-as-pulse 900ms ease-out}
.kn-e-audio-stinger.is-pulse[data-tier=lite] .kn-e-audio-stinger__hair i{animation:kn-as-fade 900ms linear}
@keyframes kn-as-pulse{0%{transform:scaleX(.05);opacity:.9}100%{transform:scaleX(1);opacity:0}}
@keyframes kn-as-fade{0%{transform:scaleX(1);opacity:.7}100%{transform:scaleX(1);opacity:0}}`;
