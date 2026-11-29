// tactile-reveal mechanism ids and re-exports of the vector art.
export const ID = 'tactile-reveal';
export const MECHANISMS = ['wax-seal', 'scratch-off', 'biometric-hold', 'fog-wipe'] as const;
export type Mechanism = (typeof MECHANISMS)[number];
export { ringSvg, sealSvg } from './art.ts';
export { buildSeal, SEALS, type SealKind } from './seals.ts';
