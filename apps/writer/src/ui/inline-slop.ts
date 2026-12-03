// hitSlop for icon buttons laid out inline: horizontal slop never exceeds half the gap, so two
// neighbours' touch areas can never overlap. Vertical slop still grows the box to 48dp.
import type { Insets } from 'react-native';
import { hitSlopFor } from './a11y.ts';

export function inlineHitSlop(box: number, gap: number): Insets {
  const base = hitSlopFor(box);
  const x = Math.max(0, Math.min(base.left ?? 0, Math.floor(gap / 2)));
  return { top: base.top, bottom: base.bottom, left: x, right: x };
}
