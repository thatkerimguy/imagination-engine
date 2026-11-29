import type { GimmickBlueprint } from '../kit.ts';
import { LITRPG_HUD } from './part-a.ts';
import { LITRPG_REST } from './part-b.ts';
import { LITRPG_AUDIO } from './part-c.ts';

export const NEW_BLUEPRINTS: GimmickBlueprint[] = [...LITRPG_HUD, ...LITRPG_REST, ...LITRPG_AUDIO];
