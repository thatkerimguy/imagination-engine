import { DNA_ARCHETYPES, DNA_ARCHETYPE_IDS, ORNAMENT_GRAMMARS } from '@kn/core/dna';
import { describe, expect, it, vi } from 'vitest';
import {
  categoryTabs,
  initialCategory,
  ORNAMENT_GROUPS,
  ornamentCategoryOf,
  presetsIn,
} from './dna-categories.ts';
import { cloneDna, patchDna } from './dna-store.ts';
import { createTimedFlag } from './timed-flag.ts';

describe('dna categories', () => {
  it('groups 12 presets as 4 / 4 / 4', () => {
    expect(categoryTabs().map((t) => [t.id, t.count])).toEqual([
      ['core', 4],
      ['genre', 4],
      ['grounded', 4],
    ]);
    const all = categoryTabs().flatMap((t) => presetsIn(t.id));
    expect([...all].sort()).toEqual([...DNA_ARCHETYPE_IDS].sort());
  });
  it('defaults to the matched preset category, core when custom', () => {
    expect(initialCategory(cloneDna(DNA_ARCHETYPES['xianxia-jade']))).toBe('genre');
    expect(initialCategory(cloneDna(DNA_ARCHETYPES['sunlit-epistolary']))).toBe('grounded');
    const tuned = patchDna(DNA_ARCHETYPES['sunlit-epistolary'], 'palette', { hue: 11 });
    expect(initialCategory(tuned)).toBe('core');
  });
});

describe('ornament groups', () => {
  it('splits the 24 grammars into 3 tabs of 8 with no overlap', () => {
    const all = [...ORNAMENT_GROUPS.core, ...ORNAMENT_GROUPS.genre, ...ORNAMENT_GROUPS.grounded];
    expect(Object.values(ORNAMENT_GROUPS).map((g) => g.length)).toEqual([8, 8, 8]);
    expect(new Set(all)).toEqual(new Set(ORNAMENT_GRAMMARS));
  });
  it('opens on the active ornament tab', () => {
    expect(ornamentCategoryOf('cyber-brackets')).toBe('core');
    expect(ornamentCategoryOf('seal-fret')).toBe('genre');
    expect(ornamentCategoryOf('catalog-punch')).toBe('grounded');
  });
});

describe('timed flag', () => {
  it('turns off after the delay and restarts on re-show', () => {
    vi.useFakeTimers();
    const seen: boolean[] = [];
    const f = createTimedFlag((v) => seen.push(v), 2000);
    f.show();
    vi.advanceTimersByTime(1500);
    f.show();
    vi.advanceTimersByTime(1500);
    expect(seen).toEqual([true, true]);
    vi.advanceTimersByTime(600);
    expect(seen).toEqual([true, true, false]);
    vi.useRealTimers();
  });
  it('cancel leaves no pending timer', () => {
    vi.useFakeTimers();
    const f = createTimedFlag(() => undefined, 2000);
    f.show();
    f.cancel();
    expect(vi.getTimerCount()).toBe(0);
    vi.useRealTimers();
  });
});
