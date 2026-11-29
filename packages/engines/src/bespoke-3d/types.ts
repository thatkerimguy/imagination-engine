// Shared shapes for the bespoke-3d spectacles.
export interface Running {
  /** Resolves when the spectacle has fully cleared (or was stopped). */
  done: Promise<void>;
  /** Instant teardown: frame loop, sound, GPU resources and the stage lease. Idempotent. */
  stop(): void;
  values?: number[];
  /** Set when the WebGL stage was lost before the beat could draw: replay it as lite. */
  lost?: boolean;
  /** Set once the stage has drawn a real (non-empty) frame; the first-frame watchdog reads it. */
  framed?: boolean;
}

export type Spectacle = 'dice-throw' | 'zippo-lighter' | 'heirloom-coin' | 'desk-compass';
export const SPECTACLES: readonly Spectacle[] = [
  'dice-throw',
  'zippo-lighter',
  'heirloom-coin',
  'desk-compass',
];
/** Grounded 2.5D Canvas 2D spectacles: zero WebGL weight, static instantly in Calm Mode. */
export type CanvasSpectacle = 'heirloom-coin' | 'desk-compass';
export const isCanvasSpectacle = (s: Spectacle): s is CanvasSpectacle =>
  s === 'heirloom-coin' || s === 'desk-compass';
