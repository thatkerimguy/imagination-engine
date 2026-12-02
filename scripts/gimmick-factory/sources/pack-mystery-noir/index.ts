// pack-mystery-noir: new blueprints only (the factory adds the taxonomy starters).
import type { GimmickBlueprint } from '../kit.ts';
import { PART_A } from './part-a.ts';

const CURATED = new Set(['broadsheet-clipping', 'foia-memo']);
export const NEW_BLUEPRINTS: GimmickBlueprint[] = [...PART_A].filter((b) => CURATED.has(b.id));
