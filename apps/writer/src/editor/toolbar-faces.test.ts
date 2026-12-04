import { describe, expect, it } from 'vitest';
import { nextHeadingTool, stripTools, TEXT_TOOLS } from './toolbar-faces.ts';

describe('docked bar strip', () => {
  it('collapses h1-h3 into one H and puts @ after quote', () => {
    const order = ['bold', 'h1', 'h2', 'h3', 'quote', 'bullet', 'addScene'] as const;
    expect(stripTools(order, [], true)).toEqual(['bold', 'heading', 'quote', 'mention', 'bullet']);
  });
  it('drops hidden tools, redundant tab glyph, and the add-block tools', () => {
    expect(stripTools(['tab', 'bold', 'italic', 'addProse'], ['italic'], false)).toEqual(['bold']);
  });
  it('cycles headings through the existing toggles', () => {
    expect(nextHeadingTool({})).toBe('h1');
    expect(nextHeadingTool({ h1: true })).toBe('h2');
    expect(nextHeadingTool({ h2: true })).toBe('h3');
    expect(nextHeadingTool({ h3: true })).toBe('h3');
  });
  it('cycles H1 → H2 → H3 → off when each pick toggles its level', () => {
    const seen: string[] = [];
    let active: Partial<Record<'h1' | 'h2' | 'h3', boolean>> = {};
    for (let i = 0; i < 5; i++) {
      const next = nextHeadingTool(active);
      seen.push(next);
      active = active[next as 'h1' | 'h2' | 'h3'] ? {} : { [next]: true };
    }
    // 4th press re-sends h3 (toggle off), so the 5th starts over at h1.
    expect(seen).toEqual(['h1', 'h2', 'h3', 'h3', 'h1']);
  });
  it('keeps separator enabled when a card is selected (not a text-only tool)', () => {
    expect(TEXT_TOOLS.has('separator')).toBe(false);
    expect(TEXT_TOOLS.has('bold')).toBe(true);
  });
});
