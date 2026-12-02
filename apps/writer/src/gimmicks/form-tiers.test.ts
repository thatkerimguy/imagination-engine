import { STARTER_BLUEPRINT_LIST } from '@kn/engines/blueprints';
import type { BlueprintFieldSpec } from '@kn/core/gimmicks';
import { describe, expect, it } from 'vitest';
import { partitionFields } from './form-tiers.ts';

describe('partitionFields (two-tier CueSheet)', () => {
  it('partitions HUD fields into Content and Style & Behavior', () => {
    const bp = STARTER_BLUEPRINT_LIST.find((b) => b.id === 'system-notification')!;
    const { content, style } = partitionFields(bp.fields);
    expect(content.map((f) => f.key)).toContain('title');
    expect(content.map((f) => f.key)).toContain('lines');
    expect(style.map((f) => f.key)).toContain('sound');
    expect(content.length + style.length).toBe(bp.fields.length);
  });

  it('keeps at least one field in Content for every starter blueprint', () => {
    for (const bp of STARTER_BLUEPRINT_LIST) {
      const { content, style } = partitionFields(bp.fields);
      expect(content.length, bp.id).toBeGreaterThan(0);
      expect(content.length + style.length, bp.id).toBe(bp.fields.length);
    }
  });

  it('falls back to all fields in Content when every field is style-only', () => {
    const onlyStyle: BlueprintFieldSpec[] = [
      { key: 'sound', label: 'Sound', type: 'boolean' },
      { key: 'accent', label: 'Accent', type: 'color' },
    ];
    const { content, style } = partitionFields(onlyStyle);
    expect(content).toHaveLength(2);
    expect(style).toHaveLength(0);
  });
});
