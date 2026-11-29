// Scoped CSS for audio-bed: a slim architectural ambient strip (stage archetype).
export const CSS = `
.kn-e.kn-e-audio-bed{display:flex;align-items:center;gap:8px;width:100%;padding:8px 12px;margin:.8em 0;border-radius:0;border-inline:0;border-block:1px solid var(--dna-rule,var(--dna-border));background:transparent;font-size:.85em;letter-spacing:.04em;color:var(--dna-muted,#b4b4b4)}
.kn-e-audio-bed[data-state=muted]{opacity:.7}
.kn-e-audio-bed .kn-e-body{display:flex;align-items:center;gap:8px;width:100%;min-width:0}
.kn-e-audio-bed__ico{flex:none;flex-shrink:0;display:inline-flex;align-items:center;color:var(--dna-muted,#b4b4b4)}
.kn-e-audio-bed__label{flex:1 1 auto;min-width:0;overflow-wrap:break-word}
.kn-e-audio-bed__status{flex-shrink:0;white-space:nowrap;font-size:.86em;color:var(--dna-muted,#b4b4b4);font-variant-numeric:tabular-nums}
.kn-e-audio-bed .kn-eq{flex-shrink:0}`;
