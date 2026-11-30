// Scoped CSS for audio-bed: a slim architectural ambient strip (stage archetype).
export const CSS = `
.kn-e.kn-e-audio-bed{display:flex;align-items:center;gap:8px;width:100%;padding:8px 12px;margin:.8em 0;border-radius:0;border-inline:0;border-block:1px solid var(--dna-rule,var(--dna-border));background:transparent;font-size:.85em;letter-spacing:.04em;color:var(--dna-muted,#b4b4b4)}
.kn-e-audio-bed[data-state=muted]{opacity:.7}
.kn-e-audio-bed .kn-e-body{display:flex;align-items:center;gap:8px;width:100%;min-width:0}
.kn-e-audio-bed__ico{flex:none;flex-shrink:0;display:inline-flex;align-items:center;color:var(--dna-muted,#b4b4b4)}
.kn-e-audio-bed__label{flex:1 1 auto;min-width:0;overflow-wrap:break-word}
.kn-e-audio-bed__status{flex-shrink:0;white-space:nowrap;font-size:.86em;color:var(--dna-muted,#b4b4b4);font-variant-numeric:tabular-nums}
.kn-e-audio-bed .kn-eq{flex-shrink:0}
.kn-e-audio-bed__strip{flex:none;display:inline-flex;align-items:center;gap:2px;height:16px;color:var(--dna-muted,#b4b4b4)}
.kn-e-audio-bed__bar{display:block;width:2px;border-radius:1px;background:currentColor;opacity:.8}
.kn-e-audio-bed__tape{display:block;max-width:48px;height:16px}
.kn-e-audio-bed__reel{transform-box:fill-box;transform-origin:center}
.kn-e-audio-bed[data-tier=high][data-state=playing] .kn-e-audio-bed__bar{transform-origin:50% 50%;animation:kn-ab-bar 1.1s ease-in-out infinite alternate;animation-delay:calc(var(--i,0)*90ms)}
.kn-e-audio-bed[data-tier=high][data-state=playing] .kn-e-audio-bed__reel{animation:kn-ab-spin 2.4s linear infinite}
@keyframes kn-ab-bar{from{transform:scaleY(.4)}to{transform:scaleY(1)}}
@keyframes kn-ab-spin{to{transform:rotate(360deg)}}
.kn-e-audio-bed[data-paused] *{animation-play-state:paused!important}`;
