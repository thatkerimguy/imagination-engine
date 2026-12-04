import type { Block, ChapterDocument } from '@kn/core';
import { describe, expect, it } from 'vitest';
import { insertBlockAt, needsLineAbove, needsSpaceBelow, previewStartId } from './line-above.ts';
import { blocksToSegments } from './prose-runs.ts';

const P = (id: string, text = 'x'): Block => ({ id, kind: 'prose', text });
const S = (id: string): Block => ({ id, kind: 'scene-break' });
const chapter = (blocks: Block[]): ChapterDocument => ({
  id: 'c',
  seasonId: 's',
  title: 't',
  status: 'draft',
  blocks,
});

describe('insertBlockAt', () => {
  it('inserts at the index and clamps', () => {
    const c = chapter([S('a'), S('b')]);
    expect(insertBlockAt(c, 0, P('n')).blocks.map((b) => b.id)).toEqual(['n', 'a', 'b']);
    expect(insertBlockAt(c, 1, P('n')).blocks.map((b) => b.id)).toEqual(['a', 'n', 'b']);
    expect(insertBlockAt(c, 9, P('n')).blocks.map((b) => b.id)).toEqual(['a', 'b', 'n']);
    expect(c.blocks).toHaveLength(2);
  });
});

describe('needsLineAbove', () => {
  const segs = blocksToSegments([S('a'), S('b'), P('c'), S('d')], { includeCues: true });
  it('flags a leading card and cards after another card only', () => {
    expect(segs.map((_, i) => needsLineAbove(segs, i))).toEqual([true, true, false, false]);
  });
});

describe('needsSpaceBelow', () => {
  const D = (id: string): Block => ({ id, kind: 'dialogue', speaker: 'A', text: 'x' });
  const below = (blocks: Block[]): boolean[] => {
    const segs = blocksToSegments(blocks, { includeCues: true });
    return segs.map((_, i) => needsSpaceBelow(segs, i));
  };
  it('pads the last stripped card before prose, never a stacked card above another card', () => {
    expect(below([S('a'), P('b')])).toEqual([true, false]);
    expect(below([P('a'), S('b'), P('c')])).toEqual([false, false, false]);
    expect(below([S('a'), S('b'), P('c')])).toEqual([false, true, false]);
    expect(below([P('a'), D('b'), S('c'), P('d')])).toEqual([false, false, true, false]);
  });
});

describe('previewStartId', () => {
  const blocks = [P('a'), P('b')];
  it('starts mid-chapter only past block 0', () => {
    expect(previewStartId(blocks, 'b')).toBe('b');
    expect(previewStartId(blocks, 'a')).toBeNull();
    expect(previewStartId(blocks, null)).toBeNull();
    expect(previewStartId(blocks, 'zzz')).toBeNull();
  });
});
