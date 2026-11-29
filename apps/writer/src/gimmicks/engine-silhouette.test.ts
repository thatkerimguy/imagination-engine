import { ENGINE_IDS } from '@kn/core/gimmicks';
import { describe, expect, it } from 'vitest';
import { silhouetteFor } from './engine-silhouette.ts';

describe('engine silhouettes', () => {
  it('has a bespoke shape for every engine, inside the unit box', () => {
    for (const e of ENGINE_IDS) {
      const rects = silhouetteFor(e);
      expect(rects.length).toBeGreaterThan(1);
      for (const [x, y, w, h] of rects) {
        expect(x).toBeGreaterThanOrEqual(0);
        expect(y).toBeGreaterThanOrEqual(0);
        expect(x + w).toBeLessThanOrEqual(1.001);
        expect(y + h).toBeLessThanOrEqual(1.001);
      }
    }
  });
  it('falls back for unknown engines', () => expect(silhouetteFor('future')).toHaveLength(1));
});
