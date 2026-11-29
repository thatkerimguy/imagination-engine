// pack-historical-epistolary: new blueprints only (the factory adds the taxonomy starters).
import type { GimmickBlueprint } from '../kit.ts';
import { PART_A } from './part-a.ts';
import { PART_B } from './part-b.ts';

export const NEW_BLUEPRINTS: GimmickBlueprint[] = [...PART_A, ...PART_B];
