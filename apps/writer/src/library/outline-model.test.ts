import { describe, expect, it } from 'vitest';
import { isDefaultPartTitle, isFlatOutline, partHeading } from './outline-model.ts';

describe('outline model', () => {
  it('is flat for one part (or none) and accordion from two', () => {
    expect(isFlatOutline(0)).toBe(true);
    expect(isFlatOutline(1)).toBe(true);
    expect(isFlatOutline(2)).toBe(false);
  });
  it('recognises generated part titles', () => {
    for (const t of ['Season 1', 'volume 12', 'Arc 3', 'Part 2', ''])
      expect(isDefaultPartTitle(t)).toBe(true);
    expect(isDefaultPartTitle('Low Tide')).toBe(false);
  });
  it('shows a custom title after the part number only', () => {
    expect(partHeading('Part', 0, 'Season 1')).toBe('Part 1');
    expect(partHeading('Part', 1, ' Low Tide ')).toBe('Part 2 · Low Tide');
  });
});
