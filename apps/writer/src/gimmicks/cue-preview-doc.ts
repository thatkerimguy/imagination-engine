// Pure Cue Live Preview builder: a 1-chapter, 1-block reader doc + DNA push + host theme.
import type { CueBlock } from '@kn/core';
import type { BookVisualDna } from '@kn/core/dna';
import type { GimmickBlueprint } from '@kn/core/gimmicks';
import type { PreviewDnaMessage, PreviewLoadMessage, PreviewTier } from '../preview/protocol.ts';
import { dnaMessage } from '../preview/protocol.ts';

export type CuePreviewTheme = 'dark' | 'light';

export const CUE_PREVIEW_IDS = {
  novel: 'cue-preview',
  season: 'cue-preview-s1',
  chapter: 'cue-preview-c1',
  block: '01M7WD7TG0SRH8FFJAF28FHTHC',
} as const;

export interface CuePreviewPacket {
  load: PreviewLoadMessage;
  dna: PreviewDnaMessage;
  theme: CuePreviewTheme;
}

export interface CuePreviewInput {
  blueprint: GimmickBlueprint;
  dna: BookVisualDna;
  theme: CuePreviewTheme;
  /** Author's edited props; null/undefined falls back to `blueprint.sampleProps`. */
  props?: Readonly<Record<string, unknown>> | null;
  tier?: PreviewTier;
}

export function cuePreviewPacket(i: CuePreviewInput): CuePreviewPacket {
  const bp = i.blueprint;
  const ids = CUE_PREVIEW_IDS;
  const block: CueBlock = {
    id: ids.block,
    kind: 'cue',
    blueprintId: bp.id,
    version: bp.version,
    props: { ...(i.props ?? bp.sampleProps) },
  };
  const inline = { [bp.id]: bp };
  const load: PreviewLoadMessage = {
    type: 'kn-preview-load',
    novel: {
      schemaVersion: 1,
      id: ids.novel,
      title: bp.name,
      author: 'Preview',
      sectionLabel: 'Part',
      theme: {},
      seasons: [ids.season],
      visualDna: i.dna,
    },
    season: { id: ids.season, title: bp.name, chapters: [ids.chapter] },
    chapter: {
      id: ids.chapter,
      seasonId: ids.season,
      title: bp.name,
      status: 'draft',
      blocks: [block],
      blueprints: inline,
    },
    tier: i.tier ?? 'auto',
    visualDna: i.dna,
    blueprints: inline,
    startBlockId: block.id,
    compact: true,
    theme: i.theme,
  };
  return { load, dna: dnaMessage(i.dna), theme: i.theme };
}
