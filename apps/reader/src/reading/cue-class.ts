// Three-class cue partition for the Reader beat queue (OVERHAUL-07C-2.1 §1.3): passive cues fire
// on scroll entry, sequenced cues play one at a time, interactive cues arm without stalling.
import type { CueBlock } from '@kn/core/guard';

export type CueClass = 'passive' | 'sequenced' | 'interactive';

const SEQUENCED: ReadonlySet<string> = new Set([
  'chat-thread',
  'bespoke-3d',
  'kinetic-prose',
  'text-alchemy',
]);
const INTERACTIVE: ReadonlySet<string> = new Set(['tactile-reveal']);

/**
 * Classifies a cue by its resolved engine id. `engineOf` resolves the engine through the chapter's
 * blueprint map (CueBlock carries only `blueprintId`); without it the blueprint id is used as-is.
 * Unknown engines (and frame-hud, artifact-doc, margin-note, telemetry-meter, spatial-layout,
 * audio-stinger) stay passive to preserve 07C-1 behavior.
 */
export function classifyCue(
  block: CueBlock,
  isInteractive?: (b: CueBlock) => boolean,
  engineOf?: (b: CueBlock) => string | null,
): CueClass {
  const engine = engineOf?.(block) ?? block.blueprintId;
  if (INTERACTIVE.has(engine) || isInteractive?.(block)) return 'interactive';
  if (SEQUENCED.has(engine)) return 'sequenced';
  return 'passive';
}
