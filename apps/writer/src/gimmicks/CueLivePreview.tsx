// Web/default Cue Live Preview: the DNA-tinted silhouette only, zero WebView. Android swaps in
// `CueLivePreview.android.tsx`, which runs the real offline reader for the one cue.
import type { BookVisualDna, ResolvedVisualDna } from '@kn/core/dna';
import type { GimmickBlueprint } from '@kn/core/gimmicks';
import type { ReactNode } from 'react';
import { radiusDp } from '../dna/dna-look.ts';
import { BlueprintSilhouette } from './BlueprintSilhouette.tsx';
import type { CuePreviewTheme } from './cue-preview-doc.ts';

export interface CueLivePreviewProps {
  blueprint: GimmickBlueprint;
  dna: BookVisualDna;
  look: ResolvedVisualDna;
  theme: CuePreviewTheme;
  /** Author's edited props; falls back to `blueprint.sampleProps`. */
  props?: Readonly<Record<string, unknown>> | null;
  /** Bumping this re-sends the preview document (Replay). */
  replayKey: number;
}

export function CueLivePreview(p: CueLivePreviewProps): ReactNode {
  return (
    <BlueprintSilhouette
      engine={p.blueprint.engine}
      look={p.look}
      size={160}
      corner={radiusDp(p.dna.ornament.radius, 1.4)}
    />
  );
}
