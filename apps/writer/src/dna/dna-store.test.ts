import { DNA_ARCHETYPES, parseVisualDna } from '@kn/core/dna';
import { describe, expect, it } from 'vitest';
import {
  dnaFromNovel,
  matchingArchetype,
  patchDna,
  patchOrnamentRadius,
  resolveNovelDna,
  serializeDna,
} from './dna-store.ts';

describe('dna store model', () => {
  it('defaults to editorial-minimal, noir-rain for Chrome Tide', () => {
    expect(dnaFromNovel({ id: 'x' })).toEqual(DNA_ARCHETYPES['editorial-minimal']);
    expect(dnaFromNovel({ id: 'vertical-slice' })).toEqual(DNA_ARCHETYPES['noir-rain']);
  });
  it('reads an archetype id or a full object, and maps retired/garbage ids to editorial-minimal', () => {
    expect(dnaFromNovel({ id: 'x', visualDna: 'xianxia-jade' })).toEqual(
      DNA_ARCHETYPES['xianxia-jade'],
    );
    expect(dnaFromNovel({ id: 'x', visualDna: 'celestial-ink' })).toEqual(
      DNA_ARCHETYPES['editorial-minimal'],
    );
    expect(dnaFromNovel({ id: 'x', visualDna: 'clinical-chart' })).toEqual(
      DNA_ARCHETYPES['editorial-minimal'],
    );
    expect(dnaFromNovel({ id: 'vertical-slice', visualDna: 'broadsheet-press' })).toEqual(
      DNA_ARCHETYPES['editorial-minimal'],
    );
    const custom = patchDna(DNA_ARCHETYPES['noir-rain'], 'palette', { hue: 12 });
    expect(dnaFromNovel({ id: 'x', visualDna: custom }).palette.hue).toBe(12);
    expect(custom.accent?.hue).toBe(12);
    expect(dnaFromNovel({ id: 'x', visualDna: { palette: 1 } })).toEqual(
      DNA_ARCHETYPES['editorial-minimal'],
    );
  });
  it('serializes an unmodified preset as its id and a tuned one as an object', () => {
    expect(serializeDna(DNA_ARCHETYPES['antique-parchment'])).toBe('antique-parchment');
    const tuned = patchDna(DNA_ARCHETYPES['antique-parchment'], 'motion', { tempo: 1.7 });
    expect(matchingArchetype(tuned)).toBeNull();
    const out = serializeDna(tuned);
    expect(typeof out).toBe('object');
    expect(parseVisualDna(out).ok).toBe(true);
  });
  it('resolves live tokens for both themes', () => {
    const r = resolveNovelDna({ id: 'x', visualDna: 'noir-rain' }, 'light');
    expect(r.colors['--dna-bg']).toMatch(/^#[0-9a-f]{6}$/i);
    expect(r.tokens['--dna-radius']).toBeTruthy();
  });
  it('drops radiusPx when the Corners chip is patched; untouched presets still match', () => {
    const base = DNA_ARCHETYPES['sunlit-epistolary'];
    expect(base.ornament.radiusPx).toBeDefined();
    expect(matchingArchetype(dnaFromNovel({ id: 'x', visualDna: 'sunlit-epistolary' }))).toBe(
      'sunlit-epistolary',
    );
    expect(serializeDna(base)).toBe('sunlit-epistolary');
    const next = patchOrnamentRadius(base, 'pill');
    expect(next.ornament.radius).toBe('pill');
    expect('radiusPx' in next.ornament).toBe(false);
    expect(matchingArchetype(next)).toBeNull();
    expect(base.ornament.radiusPx).toBeDefined();
    expect(parseVisualDna(serializeDna(next)).ok).toBe(true);
  });
});
