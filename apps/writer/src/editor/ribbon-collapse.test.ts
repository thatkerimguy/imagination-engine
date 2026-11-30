import { describe, expect, it } from 'vitest';
import { RIBBON_HEIGHT, ribbonHeight, shouldAutoCollapseMetrics } from './landscape-chrome.ts';

describe('metrics ribbon collapse model', () => {
  it('collapsed takes exactly 0 dp', () => expect(ribbonHeight(true)).toBe(0));
  it('open takes the full strip height', () => expect(ribbonHeight(false)).toBe(RIBBON_HEIGHT));
  it('the word-pill toggle flips a user collapse to 0 dp and back', () => {
    const base = { windowWidth: 400, windowHeight: 800, keyboardVisible: false };
    const open = shouldAutoCollapseMetrics({ ...base, userCollapsed: false });
    const shut = shouldAutoCollapseMetrics({ ...base, userCollapsed: true });
    expect([ribbonHeight(open), ribbonHeight(shut)]).toEqual([RIBBON_HEIGHT, 0]);
  });
  it('compact landscape with the keyboard up is also 0 dp', () => {
    const c = shouldAutoCollapseMetrics({
      windowWidth: 900,
      windowHeight: 400,
      keyboardVisible: true,
      userCollapsed: false,
    });
    expect(ribbonHeight(c)).toBe(0);
  });
});
