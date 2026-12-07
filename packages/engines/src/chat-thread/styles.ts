// chat-thread CSS: tokens only. Four layouts share one list; pending lines are hidden.
export const CSS = `
.kn-e-chat-thread__hdr{display:flex;flex-wrap:wrap;gap:6px 12px;justify-content:space-between;font-size:.78em;
letter-spacing:.12em;text-transform:uppercase;color:var(--kn-e-accent);margin-bottom:.6em}
.kn-e-chat-thread__enc{color:var(--dna-muted)}
.kn-e-chat-thread[data-enc=spoofed] .kn-e-chat-thread__enc{color:var(--dna-warn,var(--kn-e-accent))}
.kn-e-chat-thread__lines{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:.5em}
.kn-e-chat-thread__line{display:flex;flex-direction:column;gap:2px;width:100%;border-left:2px solid var(--kn-e-accent);padding-left:10px;transition:opacity .25s var(--dna-ease,ease)}
.kn-e-chat-thread__line[data-pending]{display:none}
.kn-e-chat-thread__meta{display:flex;align-items:baseline;justify-content:space-between;gap:8px;width:100%}
.kn-e-chat-thread__sender{color:var(--kn-e-accent);font-size:.82em;text-transform:uppercase;letter-spacing:.08em}
.kn-e-chat-thread__time{color:var(--dna-muted);font-size:.74em;font-variant-numeric:tabular-nums}
.kn-e-chat-thread__text{display:block;width:100%;min-width:0;font-size:13.5px;line-height:1.5;font-family:var(--dna-font-diegetic,monospace)}
.kn-e-chat-thread[data-tier=lite] .kn-e-chat-thread__line{animation:kn-ct-in .25s var(--dna-ease,ease) both}
.kn-e-chat-thread[data-tier=high] .kn-e-chat-thread__line{animation:kn-ct-in .3s var(--dna-ease,ease) both}
@keyframes kn-ct-in{from{opacity:0;transform:translateY(4px)}to{opacity:1;transform:none}}
.kn-e-chat-thread__line[data-side=system]{border-left-color:var(--dna-muted);color:var(--dna-muted);font-size:.85em}
.kn-e.kn-e-chat-thread--sms{border-radius:12px;padding:0;overflow:hidden}
.kn-e-chat-thread--sms .kn-e-body{padding:0 12px 12px}
.kn-e-chat-thread--sms .kn-e-chat-thread__hdr{margin:0 -12px 10px;padding:8px 12px;background:var(--dna-surface-alt,var(--dna-surface));border-bottom:1px solid var(--dna-border);align-items:center;flex-wrap:nowrap}
.kn-e-chat-thread__chan{flex:1;min-width:0}
.kn-e-chat-thread--sms .kn-e-chat-thread__line{border-left:0;padding-left:0;width:auto;max-width:85%;align-self:flex-start;align-items:flex-start}
.kn-e-chat-thread--sms .kn-e-chat-thread__line[data-side=right]{align-self:flex-end;align-items:flex-end}
.kn-e-chat-thread--sms .kn-e-chat-thread__meta{width:auto;gap:6px;margin-bottom:2px;font-size:.82em;opacity:.75}
.kn-e-chat-thread--sms .kn-e-chat-thread__line[data-cont=true] .kn-e-chat-thread__sender{display:none}
.kn-e-chat-thread--sms .kn-e-chat-thread__line[data-side=right] .kn-e-chat-thread__sender{display:none}
.kn-e-chat-thread--sms .kn-e-chat-thread__line[data-cont=true] .kn-e-chat-thread__meta:not(:has(.kn-e-chat-thread__time)){display:none}
.kn-e-chat-thread--sms .kn-e-chat-thread__text{width:auto;padding:8px 12px;font-family:var(--dna-font-prose,inherit);
background:var(--dna-surface-alt,var(--dna-surface));border-radius:14px 14px 14px 3px}
.kn-e-chat-thread--sms [data-side=right] .kn-e-chat-thread__text{background-color:var(--dna-accent-soft);
background-color:color-mix(in oklch,var(--kn-e-accent) 22%,var(--dna-surface-alt,var(--dna-surface)));
border:1px solid color-mix(in oklch,var(--kn-e-accent) 46%,transparent);color:var(--dna-ink);border-radius:14px 14px 3px 14px}
.kn-e-chat-thread__typing{display:inline-flex;gap:4px;padding:8px 12px;border-radius:14px 14px 14px 3px;
background:var(--dna-surface-alt,var(--dna-surface));align-self:flex-start}
.kn-e-chat-thread__typing i{width:6px;height:6px;border-radius:50%;background:var(--dna-muted);animation:kn-ct-dot 1.2s ease-in-out infinite}
.kn-e-chat-thread__typing i:nth-child(2){animation-delay:.2s}.kn-e-chat-thread__typing i:nth-child(3){animation-delay:.4s}
@keyframes kn-ct-dot{0%,100%{opacity:.25}50%{opacity:1}}
.kn-e-chat-thread--telepathy{text-align:center;font-family:var(--dna-font-prose,serif)}
.kn-e-chat-thread--telepathy .kn-e-chat-thread__hdr{justify-content:center;gap:8px;padding-bottom:.4em;border-bottom:1px solid var(--dna-rule,var(--dna-border));font-style:italic;letter-spacing:.08em}
.kn-e-chat-thread--telepathy .kn-e-chat-thread__chan{flex:0 1 auto}
/* Telepathy lanes follow the speaker's side, not list parity: left voices left, the hero right. */
.kn-e-chat-thread--telepathy .kn-e-chat-thread__line{border-left:0;padding-left:0;font-style:italic;opacity:.85;
width:auto;max-width:82%;align-self:flex-start;align-items:flex-start;text-align:start}
.kn-e-chat-thread--telepathy .kn-e-chat-thread__line[data-side=right]{align-self:flex-end;align-items:flex-end;text-align:end}
.kn-e-chat-thread--telepathy .kn-e-chat-thread__line[data-side=system]{align-self:center;align-items:center;text-align:center;max-width:100%}
.kn-e-chat-thread--telepathy .kn-e-chat-thread__text{text-shadow:0 0 12px var(--kn-e-accent);font-family:inherit}
.kn-e-chat-thread--telepathy .kn-e-chat-thread__meta{width:auto;font-style:normal;font-size:.78em;opacity:.7}
.kn-e-chat-thread--telepathy .kn-e-chat-thread__line[data-cont=true] .kn-e-chat-thread__meta{display:none}
.kn-e-chat-thread[data-paused] *{animation-play-state:paused!important}
.kn-e-chat-thread--intercom .kn-e-chat-thread__sender{letter-spacing:.12em}
`;
