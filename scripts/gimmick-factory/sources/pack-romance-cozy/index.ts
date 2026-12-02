// pack-romance-cozy: new blueprints only (the factory adds the taxonomy starters).
import type { GimmickBlueprint } from '../kit.ts';
import { PART_A } from './part-a.ts';
import { PART_B } from './part-b.ts';

const CURATED = new Set([
  'unsent-draft-rewrite',
  'train-ticket-cafe-receipt',
  'linen-envelope-flap',
]);
export const NEW_BLUEPRINTS: GimmickBlueprint[] = [...PART_A, ...PART_B].filter((b) =>
  CURATED.has(b.id),
);
