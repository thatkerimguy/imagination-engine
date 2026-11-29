// Memoized pure-RN silhouette of a gimmick engine, tinted by the book's DNA. No animation.
import type { ResolvedVisualDna } from '@kn/core/dna';
import { memo, type ReactNode } from 'react';
import { View } from 'react-native';
import { withAlpha } from '../ui/tokens.ts';
import { silhouetteFor, type Tone } from './engine-silhouette.ts';

export interface BlueprintSilhouetteProps {
  engine: string;
  look: ResolvedVisualDna;
  /** Square side in dp (56 in list rows, larger in the preview drawer). */
  size: number;
  /** Corner radius of the tile, in dp. */
  corner: number;
}

function SilhouetteImpl({ engine, look, size, corner }: BlueprintSilhouetteProps): ReactNode {
  const c = look.colors;
  const ink = c['--dna-ink'] as `#${string}`;
  const accent = c['--dna-accent'] as `#${string}`;
  const tone: Record<Tone, string> = {
    accent,
    ink: withAlpha(ink, 0.55),
    faint: withAlpha(ink, 0.22),
  };
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        width: size,
        height: size,
        borderRadius: corner,
        borderWidth: 1.5,
        borderColor: accent,
        backgroundColor: c['--dna-surface'],
        overflow: 'hidden',
      }}
    >
      {silhouetteFor(engine).map(([x, y, w, h, t, round], i) => (
        <View
          key={i}
          style={{
            position: 'absolute',
            left: x * size,
            top: y * size,
            width: w * size,
            height: h * size,
            backgroundColor: tone[t],
            borderRadius: round ? Math.min(w, h) * size * 0.5 : 2,
          }}
        />
      ))}
    </View>
  );
}

export const BlueprintSilhouette = memo(SilhouetteImpl);
