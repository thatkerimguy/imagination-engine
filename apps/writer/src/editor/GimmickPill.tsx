// Cue pill for inline v1.0 cue blocks (v1 LegacyPill purged).
import type { ReactNode } from 'react';
import { CuePill } from '../gimmicks/CuePill.tsx';
import type { CueBlockT } from './block-types.ts';

export function GimmickPill(p: { block: CueBlockT; onOpen(): void }): ReactNode {
  return <CuePill block={p.block} onOpen={p.onOpen} />;
}
