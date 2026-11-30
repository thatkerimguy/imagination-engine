import { expect, it } from 'vitest';
import { studioTab } from './studio-tab.ts';

it('opens Look only for tab=look', () => {
  expect(studioTab('look')).toBe('look');
  expect(studioTab(['look'])).toBe('look');
  expect(studioTab(undefined)).toBe('details');
  expect(studioTab('x')).toBe('details');
});
