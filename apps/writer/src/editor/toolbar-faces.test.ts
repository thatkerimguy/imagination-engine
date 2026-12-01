import { describe, expect, it } from 'vitest';
import { nextHeadingTool, stripTools } from './toolbar-faces.ts';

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
});
