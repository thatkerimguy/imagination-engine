// How a cue reads outside the reader (read-aloud, DOCX, PDF, EPUB 3, Markdown, TXT, Royal Road).
// Every cue renders from its blueprint's `exports` templates through `renderBlueprintExport`.
import type { CueBlock } from '@kn/core';
import {
  guardBlueprint,
  renderBlueprintExport,
  resolveBlueprintProps,
  type BlueprintProps,
  type ExportFormat as TemplateFormat,
  type GimmickBlueprint,
} from '@kn/core/gimmicks';
import { starterBlueprint } from '@kn/engines/blueprints';
import type { GimmickMode } from './book-model.ts';

/** One printed line. `text` is plain (not markup). */
export interface CueLine {
  text: string;
  speaker?: string;
  italic?: boolean;
}

export type InlineBlueprints = Readonly<Record<string, unknown>> | undefined;

/** The cue's blueprint: the chapter's inline copy (re-guarded) first, then the starter pack. */
export function cueBlueprint(block: CueBlock, inline?: InlineBlueprints): GimmickBlueprint | null {
  const id = block.blueprintId;
  const own = inline?.[id];
  if (own !== undefined) {
    const g = guardBlueprint(own);
    if (g.ok) return g.blueprint;
  }
  return starterBlueprint(id);
}

/** Field values merged over the blueprint defaults (invalid props fall back to the defaults). */
function cueProps(bp: GimmickBlueprint, block: CueBlock): BlueprintProps {
  const r = resolveBlueprintProps(bp, block.props);
  return r.ok ? r.props : bp.defaultProps;
}

/** A cue rendered through one of its blueprint's export templates. */
export function renderCue(
  block: CueBlock,
  format: TemplateFormat,
  inline?: InlineBlueprints,
): { blueprint: GimmickBlueprint; text: string } | null {
  const bp = cueBlueprint(block, inline);
  if (!bp) return null;
  let text = renderBlueprintExport(bp, cueProps(bp, block), format);
  if (bp.engine === 'text-alchemy') {
    text = text.replace(/\[\[(.+?)\]\]/g, '[$1]');
  }
  return { blueprint: bp, text };
}

/** The lines a cue contributes under `mode`. */
export function gimmickLines(
  block: CueBlock,
  mode: GimmickMode,
  inline?: InlineBlueprints,
): CueLine[] {
  if (mode === 'omit') return [];
  if (mode === 'summary') {
    const r = renderCue(block, 'summary', inline);
    return r ? [{ text: `[${r.blueprint.name}: ${r.text || r.blueprint.tagline}]` }] : [];
  }
  const r = renderCue(block, 'transcript', inline);
  if (!r) return [];
  const lines = r.text
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .map((text) => ({ text }));
  return lines.length ? lines : [{ text: r.blueprint.name, italic: true }];
}
