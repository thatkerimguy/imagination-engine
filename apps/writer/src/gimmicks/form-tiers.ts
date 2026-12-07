// Pure two-tier partition for BlueprintForm: Content (always open) vs Style & Behavior (collapsed).
import type { BlueprintFieldSpec } from '@kn/core/gimmicks';

const STYLE_FIELD_KEYS: ReadonlySet<string> = new Set([
  'accentRole',
  'colorRole',
  'sound',
  'trigger',
  'holdSeconds',
  'lineDelay',
  'material',
  'throwFrom',
  'spectacle',
  'style',
  'mode',
  'effect',
  'mechanism',
  'seal',
  'sealStyle',
  'settledText',
  'statusLabel',
  'steadyLabel',
  'min',
  'warnWhen',
  'docType',
  'encryption',
  'layout',
  'foley',
  'gain',
  'pitchShift',
  'intensity',
  'durationMs',
  'density',
  'wind',
  'speed',
  'volume',
  'fadeMs',
  'fullBleed',
  'stop',
  'scene',
  'preset',
]);

export interface FieldTiers {
  content: BlueprintFieldSpec[];
  style: BlueprintFieldSpec[];
}

export const isStyleField = (f: BlueprintFieldSpec): boolean =>
  f.type === 'boolean' || f.type === 'color' || STYLE_FIELD_KEYS.has(f.key);

/**
 * Splits blueprint fields into primary author Content (always open) and Style & Behavior
 * (collapsed accordion). If a blueprint has no content fields, all fields remain open.
 */
export function partitionFields(fields: readonly BlueprintFieldSpec[]): FieldTiers {
  const content: BlueprintFieldSpec[] = [];
  const style: BlueprintFieldSpec[] = [];
  for (const f of fields) {
    if (isStyleField(f)) style.push(f);
    else content.push(f);
  }
  return content.length > 0 ? { content, style } : { content: [...fields], style: [] };
}
