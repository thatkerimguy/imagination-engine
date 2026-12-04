// The Cue Live Preview document: one chapter, one cue block, edited props or sample fallback.
import { parseChapterDocument, parseNovelManifest, parseSeasonManifest } from '@kn/core';
import type { GimmickBlueprint } from '@kn/core/gimmicks';
import { isSignedPackShape } from '@kn/core/gimmicks/packs';
import { describe, expect, it } from 'vitest';
import { dnaFromNovel } from '../dna/dna-store.ts';
import { BUNDLED_PACKS } from '../packs/bundled.ts';
import { CUE_PREVIEW_IDS, cuePreviewPacket } from './cue-preview-doc.ts';

const SIGNED = BUNDLED_PACKS.filter(isSignedPackShape).flatMap((p) => p.blueprints);
const bp = SIGNED[0] as GimmickBlueprint;
const dna = dnaFromNovel({ id: 'any' });

describe('cuePreviewPacket', () => {
  it('builds a single-block preview load with the blueprint inline', () => {
    const { load } = cuePreviewPacket({ blueprint: bp, dna, theme: 'dark' });
    expect(load.type).toBe('kn-preview-load');
    expect(load.chapter.blocks).toHaveLength(1);
    const block = load.chapter.blocks[0];
    expect(block?.kind).toBe('cue');
    expect(block?.id).toBe(CUE_PREVIEW_IDS.block);
    expect(load.startBlockId).toBe(CUE_PREVIEW_IDS.block);
    expect(load.blueprints?.[bp.id]).toBe(bp);
    expect(load.season.chapters).toEqual([load.chapter.id]);
    expect(load.novel.seasons).toEqual([load.season.id]);
  });

  it('falls back to sampleProps and copies edited props without aliasing', () => {
    const fallback = cuePreviewPacket({ blueprint: bp, dna, theme: 'light' });
    const b0 = fallback.load.chapter.blocks[0];
    expect(b0?.kind === 'cue' && b0.props).toEqual(bp.sampleProps);
    const edited = { ...bp.sampleProps, __probe: 1 };
    const live = cuePreviewPacket({ blueprint: bp, dna, theme: 'light', props: edited });
    const b1 = live.load.chapter.blocks[0];
    expect(b1?.kind === 'cue' && b1.props).toEqual(edited);
    expect(b1?.kind === 'cue' && b1.props).not.toBe(edited);
    expect(
      cuePreviewPacket({ blueprint: bp, dna, theme: 'dark', props: null }).load.chapter.blocks[0],
    ).toEqual(b0);
  });

  it('carries DNA, theme and tier', () => {
    const p = cuePreviewPacket({ blueprint: bp, dna, theme: 'dark', tier: 'lite' });
    expect(p.dna).toEqual({ type: 'dna', dna });
    expect(p.load.visualDna).toBe(dna);
    expect(p.theme).toBe('dark');
    expect(p.load.tier).toBe('lite');
  });

  it('asks the reader for the compact layout in the Writer scheme', () => {
    const dark = cuePreviewPacket({ blueprint: bp, dna, theme: 'dark' }).load;
    expect(dark.compact).toBe(true);
    expect(dark.theme).toBe('dark');
    const light = cuePreviewPacket({ blueprint: bp, dna, theme: 'light' }).load;
    expect(light.compact).toBe(true);
    expect(light.theme).toBe('light');
  });

  it('passes the core manifest and chapter schemas for every signed blueprint', () => {
    for (const b of SIGNED) {
      const { load } = cuePreviewPacket({ blueprint: b, dna, theme: 'light' });
      expect(parseNovelManifest(load.novel).ok).toBe(true);
      expect(parseSeasonManifest(load.season).ok).toBe(true);
      expect(parseChapterDocument(load.chapter).ok, b.id).toBe(true);
    }
  });
});
