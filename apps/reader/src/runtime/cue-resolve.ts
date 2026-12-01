// Resolves a chapter `cue` block to a blueprint + validated props. The blueprint comes from the
// chapter's inline `blueprints` map (re-guarded, the published path) and falls back to the lazily
// loaded starter set (sandbox, dev books).
import {
  guardBlueprint,
  resolveBlueprintProps,
  type BlueprintProps,
  type GimmickBlueprint,
} from '@kn/core/gimmicks';
import type { HostRequest } from './block-host.ts';

export type ResolvedCue =
  { ok: true; blueprint: GimmickBlueprint; props: BlueprintProps } | { ok: false; error: string };

export async function resolveCue(
  req: HostRequest,
  inline: Record<string, unknown> | undefined,
): Promise<ResolvedCue> {
  const { blueprintId } = req;
  let blueprint: GimmickBlueprint | null;
  const own = inline?.[blueprintId];
  if (own !== undefined) {
    const g = guardBlueprint(own);
    if (!g.ok)
      return { ok: false, error: `Blueprint “${blueprintId}” was rejected: ${g.errors[0]}` };
    blueprint = g.blueprint;
  } else {
    blueprint = (await import('@kn/engines/blueprints')).starterBlueprint(blueprintId);
  }
  if (!blueprint) return { ok: false, error: `Unknown cue “${blueprintId}”.` };
  if (req.version > blueprint.version) {
    return {
      ok: false,
      error: `${blueprint.name} v${req.version} needs a newer reader (has v${blueprint.version}).`,
    };
  }
  const props = resolveBlueprintProps(blueprint, req.props);
  if (!props.ok)
    return { ok: false, error: `${blueprint.name}: ${props.errors.slice(0, 3).join('; ')}` };
  return { ok: true, blueprint, props: props.props };
}
