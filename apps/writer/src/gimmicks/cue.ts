// Pure helpers for v1.0 `cue` blocks: top-level `blueprintId`, `version`, and `props`.
import type { CueBlock } from '@kn/core';
import type { GimmickBlueprint, BlueprintProps } from '@kn/core/gimmicks';
import { renderBlueprintExport, resolveBlueprintProps } from '@kn/core/gimmicks';
import { starterBlueprint } from '@kn/engines/blueprints';
import { createCueBlock } from '../store/chapter-ops.ts';

export type { CueBlock };

/** A new cue block seeded with the blueprint's default field values. */
export function buildCueBlock(bp: GimmickBlueprint): CueBlock {
  return createCueBlock(bp.id, bp.version, { ...bp.defaultProps });
}

/** Synchronous lookup in the bundled starter pack; the catalog hook covers other packs. */
export const starterCueBlueprint = (blueprintId: string): GimmickBlueprint | null =>
  starterBlueprint(blueprintId);

/** One-line plain-text summary of a cue ("LEVEL UP · Level 7"), safe for invalid props. */
export function cueSummary(bp: GimmickBlueprint, props: Readonly<Record<string, unknown>>): string {
  const resolved = resolveBlueprintProps(bp, props);
  const values: BlueprintProps = resolved.ok ? resolved.props : bp.defaultProps;
  const text = renderBlueprintExport(bp, values, 'summary').replace(/\s+/g, ' ').trim();
  return text || bp.tagline;
}
