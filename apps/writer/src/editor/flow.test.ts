import type { Block, ChapterDocument } from '@kn/core';
import { describe, expect, it } from 'vitest';
import { createHistory, pushHistory, undo } from './history.ts';
import {
  detectAutoSceneBreak,
  exitDialogueInFlow,
  isAttachmentEmpty,
  isBridgingEmptyRun,
  normalizeFlow,
  precedingAttachment,
  removeBlockInFlow,
  shouldExitDialogue,
  splitRunAtCaret,
  splitRunAtRule,
} from './flow.ts';
import { blocksToSegments } from './prose-runs.ts';

const p = (id: string, text: string, extra: Partial<Block> = {}): Block =>
  ({ id, kind: 'prose', text, ...extra }) as Block;
const dlg = (id: string, speaker = 'KAI', text = 'Hold.'): Block => ({
  id,
  kind: 'dialogue',
  speaker,
  text,
});
const brk = (id: string, label?: string): Block => ({
  id,
  kind: 'scene-break',
  ...(label ? { label } : {}),
});
const cue = (id: string): Block => ({
  id,
  kind: 'cue',
  blueprintId: 'dice-throw-3d',
  version: 1,
  props: {},
});

function makeIds() {
  let n = 0;
  return () => `gen-${++n}`;
}

describe('normalizeFlow', () => {
  it('Invariant 1: empty array becomes a single empty prose block', () => {
    const out = normalizeFlow([], makeIds());
    expect(out).toEqual([{ id: 'gen-1', kind: 'prose', text: '' }]);
  });

  it('Invariant 2: appends an empty trailing prose block after any trailing attachment', () => {
    for (const tail of [dlg('d1'), brk('s1'), cue('c1')]) {
      const out = normalizeFlow([p('p1', 'Hello'), tail], makeIds());
      expect(out.map((b) => b.kind)).toEqual(['prose', tail.kind, 'prose']);
      expect((out[2] as Extract<Block, { kind: 'prose' }>).text).toBe('');
    }
  });

  it('is referentially stable when already normalized (preserves trailing prose ID)', () => {
    const blocks = [p('p1', 'Hello'), dlg('d1'), p('tail', '')];
    expect(normalizeFlow(blocks, makeIds())).toBe(blocks);
  });

  it('Invariant 3: collapses consecutive empty plain prose blocks', () => {
    const out = normalizeFlow([dlg('d1'), p('e1', ''), p('e2', ''), brk('s1')], makeIds());
    expect(out.map((b) => b.id)).toEqual(['d1', 'e1', 's1', 'gen-1']);
  });
});

describe('isBridgingEmptyRun', () => {
  it('identifies empty prose strictly between two attachments', () => {
    const blocks = [dlg('d1'), p('bridge', ''), cue('c1'), p('tail', '')];
    const segs = blocksToSegments(blocks, { includeCues: true });
    expect(segs.map((_, i) => isBridgingEmptyRun(segs, i))).toEqual([false, true, false, false]);
  });

  it('returns false when the bridging prose has text', () => {
    const blocks = [dlg('d1'), p('bridge', 'hi'), cue('c1'), p('tail', '')];
    const segs = blocksToSegments(blocks, { includeCues: true });
    expect(isBridgingEmptyRun(segs, 1)).toBe(false);
  });
});

describe('splitRunAtCaret', () => {
  it('splits a prose block at the exact selection into [before, attachment, after]', () => {
    const ids = makeIds();
    const res = splitRunAtCaret(
      [p('p1', 'Hello world')],
      'p1',
      { start: 5, end: 6 },
      brk('s1'),
      ids,
    );
    expect(res.blocks).toEqual([p('p1', 'Hello'), brk('s1'), p('gen-1', 'world')]);
    expect(res.afterProseId).toBe('gen-1');
  });

  it('replaces an empty canvas block cleanly without leaving an orphan above', () => {
    const ids = makeIds();
    const res = splitRunAtCaret([p('p1', '')], 'p1', { start: 0, end: 0 }, dlg('d1', '', ''), ids);
    expect(res.blocks).toEqual([dlg('d1', '', ''), p('gen-1', '')]);
    expect(res.afterProseId).toBe('gen-1');
  });

  it('inserts before a trailing empty canvas when no target block is selected', () => {
    const ids = makeIds();
    const res = splitRunAtCaret([p('p1', 'Intro'), p('tail', '')], null, null, cue('c1'), ids);
    expect(res.blocks).toEqual([p('p1', 'Intro'), cue('c1'), p('tail', '')]);
    expect(res.afterProseId).toBe('tail');
  });

  it('single undo step cleanly rejoins beforeProse + afterProse', () => {
    const ids = makeIds();
    const initial: ChapterDocument = {
      id: 'ch1',
      seasonId: 's1',
      title: 'One',
      status: 'draft',
      blocks: [p('p1', 'Before After')],
    };
    const h0 = createHistory(initial);
    const split = splitRunAtCaret(initial.blocks, 'p1', { start: 6, end: 7 }, brk('s1'), ids);
    const h1 = pushHistory(h0, { ...initial, blocks: split.blocks }, { kind: 'boundary' });
    expect(h1.present.blocks).toHaveLength(3);
    const undone = undo(h1);
    expect(undone.present.blocks).toEqual([p('p1', 'Before After')]);
  });
});

describe('auto scene-break (--- + Enter)', () => {
  it('detects standalone --- followed by newline', () => {
    expect(detectAutoSceneBreak('Rain fell.\n---', 'Rain fell.\n---\n')).toEqual({
      before: 'Rain fell.',
      after: '',
    });
    expect(detectAutoSceneBreak('---', '---\nNext')).toEqual({ before: '', after: 'Next' });
    expect(detectAutoSceneBreak('Hello---', 'Hello---\n')).toBeNull();
  });

  it('splits the run around a scene-break in one atomic step', () => {
    const ids = makeIds();
    const res = splitRunAtRule(
      [p('p1', 'Rain fell.\n---')],
      { blockIds: ['p1'] },
      'Rain fell.',
      'Morning came.',
      { id: 's1', kind: 'scene-break' },
      ids,
    );
    expect(res.blocks).toEqual([
      p('p1', 'Rain fell.'),
      { id: 's1', kind: 'scene-break' },
      p('gen-1', 'Morning came.'),
    ]);
    expect(res.afterProseId).toBe('gen-1');
  });

  it('preserves hidden cues and splits multi-paragraph tails cleanly', () => {
    const blocks = [p('p1', 'One'), cue('c1'), p('p2', 'Two')];
    const res = splitRunAtRule(
      blocks,
      { blockIds: ['p1', 'p2'] },
      'One',
      'Two\n\nThree',
      { id: 's1', kind: 'scene-break' },
      makeIds(),
    );
    expect(res.blocks.some((b) => b.id === 'c1')).toBe(true);
    expect(res.blocks.filter((b) => b.kind === 'prose').every((b) => !b.text.includes('\n\n'))).toBe(
      true,
    );
  });
});

describe('Gboard-safe dialogue exit', () => {
  it('exits on double-Enter and strips the trailing blank line', () => {
    expect(shouldExitDialogue('Watch out.\n', 'Watch out.\n\n')).toEqual({
      exit: true,
      cleanedText: 'Watch out.',
    });
    expect(shouldExitDialogue('Watch out.', 'Watch out.\n')).toBeNull();
  });

  it('exits on Enter in an empty spoken line', () => {
    expect(shouldExitDialogue('', '\n')).toEqual({ exit: true, cleanedText: '' });
  });

  it('commits cleaned dialogue text and ensures a live prose block beneath', () => {
    const ids = makeIds();
    const res = exitDialogueInFlow([dlg('d1', 'KAI', 'Watch out.\n')], 'd1', 'Watch out.', ids);
    expect(res.blocks).toEqual([dlg('d1', 'KAI', 'Watch out.'), p('gen-1', '')]);
    expect(res.afterProseId).toBe('gen-1');
  });
});

describe('safe attachment deletion', () => {
  it('marks only empty scene breaks and empty speaker lines as zero-confirm', () => {
    expect(isAttachmentEmpty(brk('s1'))).toBe(true);
    expect(isAttachmentEmpty(brk('s1', 'Act II'))).toBe(false);
    expect(isAttachmentEmpty(dlg('d1', '', ''))).toBe(true);
    expect(isAttachmentEmpty(dlg('d1', 'KAI', ''))).toBe(false);
    expect(isAttachmentEmpty(cue('c1'))).toBe(false);
  });

  it('removes an attachment and focuses preceding prose so adjacent runs merge', () => {
    const blocks = [p('p1', 'Before'), brk('s1'), p('p2', 'After')];
    const res = removeBlockInFlow(blocks, 's1', makeIds());
    expect(res.blocks).toEqual([p('p1', 'Before'), p('p2', 'After')]);
    expect(res.focusBlockId).toBe('p1');
    expect(blocksToSegments(res.blocks, { includeCues: true })).toHaveLength(1);
  });

  it('finds the preceding attachment for Backspace-at-start', () => {
    const blocks = [p('p1', 'Intro'), brk('s1'), p('tail', '')];
    expect(precedingAttachment(blocks, 'tail')?.id).toBe('s1');
    expect(precedingAttachment(blocks, 'p1')).toBeNull();
  });
});
