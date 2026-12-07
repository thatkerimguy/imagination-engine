// Scoped CSS for margin-note. Colours come from DNA tokens only; frameless (no box, no ornament).
export const CSS = `
.kn-e.kn-e-margin-note{padding:2px 0;margin:.5em 0;font-family:inherit}
.kn-e-margin-note__line{margin:0}
.kn-e-margin-note__anchor{border-bottom:1px dashed var(--kn-e-accent);cursor:pointer;overflow-wrap:anywhere}
.kn-e-margin-note--scratch-out .kn-e-margin-note__anchor{border-bottom:0;text-decoration:line-through;text-decoration-thickness:2px;text-decoration-color:var(--dna-warn,#f6ad55)}
.kn-e-margin-note--pov-whisper .kn-e-margin-note__anchor{font-style:italic}
.kn-e-margin-note__pill{position:relative;margin-inline-start:3px;vertical-align:super;font-size:.72em;padding:0;background:none;border:0;display:inline-flex;align-items:center;justify-content:center;line-height:1}
.kn-e-margin-note__pill::after{content:"";position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:max(100%,44px);height:44px}
.kn-e-margin-note__pill-in{padding:1px 6px;border:1px solid color-mix(in srgb,var(--kn-e-accent) 70%,transparent);border-radius:999px;color:var(--kn-e-accent);font-family:var(--dna-font-diegetic,monospace);font-variant-numeric:tabular-nums;white-space:nowrap}
.kn-e-margin-note__pill[aria-expanded=true] .kn-e-margin-note__pill-in{background:var(--kn-e-accent);color:var(--dna-bg,#000)}
.kn-e-margin-note__callout{position:relative;min-height:40px;margin:6px 0 0;padding:6px 48px 6px 12px;border-left:2px solid var(--kn-e-accent);color:var(--dna-ink,#e6e6e6);font-family:var(--dna-font-diegetic,inherit);font-size:.9em;overflow-wrap:anywhere}
.kn-e-margin-note__title{display:block;margin-bottom:4px;font-family:var(--dna-font-display,inherit)}
.kn-e-margin-note__text{margin:0;white-space:pre-line}
.kn-e-margin-note__by{display:block;margin-top:6px;color:var(--dna-muted,#b4b4b4)}
.kn-e-margin-note__close{position:absolute;top:6px;inset-inline-end:6px;width:32px;height:32px;border-radius:999px;display:inline-flex;align-items:center;justify-content:center;padding:0;background:var(--dna-accent-soft,rgba(255,255,255,.06));color:var(--dna-muted,#b4b4b4);border:0;cursor:pointer;font-size:1.1em;line-height:1}
.kn-e-margin-note--footnote .kn-e-margin-note__callout{color:var(--dna-muted,#b4b4b4)}
.kn-e-margin-note--lore-card .kn-e-margin-note__callout{background:var(--dna-accent-soft,transparent)}
.kn-e-margin-note--scratch-out .kn-e-margin-note__callout{font-style:italic;border-left-color:var(--dna-warn,#f6ad55)}
.kn-e-margin-note--pov-whisper .kn-e-margin-note__callout{font-style:italic;text-shadow:0 0 12px color-mix(in srgb,var(--kn-e-accent) 45%,transparent)}
[data-tier=high] .kn-e-margin-note__callout:not([hidden]){animation:kn-mn-in var(--dna-dur,240ms) var(--dna-ease,ease-out)}
[data-tier=high][data-state=idle] .kn-e-margin-note__callout:not([hidden]){opacity:0;transition:opacity 180ms ease-out}
[data-tier=lite] .kn-e-margin-note__callout:not([hidden]){animation:kn-mn-fade var(--dna-dur,240ms) linear}
.kn-e-margin-note.is-nudge .kn-e-margin-note__pill-in{animation:kn-mn-nudge 600ms ease-in-out}
[data-paused] .kn-e-margin-note__pill-in,[data-paused] .kn-e-margin-note__callout{animation-play-state:paused}
@keyframes kn-mn-in{from{opacity:0;transform:translateY(-4px)}to{opacity:1;transform:none}}
@keyframes kn-mn-fade{from{opacity:0}to{opacity:1}}
@keyframes kn-mn-nudge{0%,100%{opacity:1}50%{opacity:.55}}
@media print{.kn-e-margin-note__callout[hidden]{display:block}}`;
