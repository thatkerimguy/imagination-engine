// Compact Layer 2 Scene Atmosphere chip picker (Sound, Particles, Lighting) shared by
// SceneBreakEditor and chapter-opening OutlineSheet. Pure preset data, zero @kn/engines imports.
import type { AtmosphereMeta } from '@kn/core';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import {
  AUDIO_PRESET_OPTIONS,
  LIGHTING_PRESET_OPTIONS,
  PARTICLE_PRESET_OPTIONS,
  atmosphereOptionLabel,
  atmosphereSummary,
  patchAtmosphere,
  type AtmospherePresetOption,
} from '../gimmicks/atmosphere-presets.ts';

export { atmosphereSummary, patchAtmosphere };
import { useBilling } from '../billing/BillingProvider.tsx';
import { isAtmosphereChangeUnlocked } from '../billing/entitlement.ts';
import { Glyph, type GlyphName } from '../ui/Glyph.tsx';
import { PopoverMenu } from '../ui/PopoverMenu.tsx';
import { Press } from '../ui/Press.tsx';
import { Txt } from '../ui/Txt.tsx';
import { hitSlopFor } from '../ui/a11y.ts';
import { useTheme } from '../ui/theme.tsx';
import { radius, space } from '../ui/tokens.ts';

type AxisKey = keyof AtmosphereMeta;

interface AxisSpec {
  key: AxisKey;
  slug: 'audio' | 'particle' | 'lighting';
  label: string;
  icon: GlyphName;
  options: readonly AtmospherePresetOption[];
}

const AXES: readonly AxisSpec[] = [
  { key: 'audioPreset', slug: 'audio', label: 'Sound', icon: 'volume-2', options: AUDIO_PRESET_OPTIONS },
  {
    key: 'particlePreset',
    slug: 'particle',
    label: 'Particles',
    icon: 'wind',
    options: PARTICLE_PRESET_OPTIONS,
  },
  {
    key: 'lightingPreset',
    slug: 'lighting',
    label: 'Lighting',
    icon: 'sun',
    options: LIGHTING_PRESET_OPTIONS,
  },
];

export interface AtmosphereControlsProps {
  value: AtmosphereMeta | undefined;
  onChange(next: AtmosphereMeta | undefined): void;
  prefix: string;
  /** Runs before the upgrade sheet opens (e.g. close a host sheet: no stacked Android modals). */
  onBeforeUpgrade?: () => void;
}

export function AtmosphereControls(p: AtmosphereControlsProps): ReactNode {
  const { value, onChange, prefix } = p;
  const { colors } = useTheme();
  const { unlocked, openUpgrade } = useBilling();
  return (
    <View style={styles.row} testID={prefix}>
      {AXES.map((ax) => {
        const cur = value?.[ax.key] ?? 'none';
        const active = cur !== 'none';
        const currentLabel = atmosphereOptionLabel(ax.key, cur);
        return (
          <PopoverMenu
            key={ax.key}
            accessibilityLabel={`${ax.label}: ${currentLabel}`}
            items={ax.options.map((opt) => {
              const locked = !isAtmosphereChangeUnlocked(opt.id, unlocked);
              return {
                label: opt.label,
                icon: cur === opt.id ? 'check' : locked ? 'lock' : undefined,
                onPress: () => {
                  if (!locked) return onChange(patchAtmosphere(value, ax.key, opt.id));
                  p.onBeforeUpgrade?.();
                  openUpgrade('atmosphere');
                },
                testID: `${prefix}-${ax.slug}-${opt.id}`,
              };
            })}
            renderTrigger={(open) => (
              <Press
                accessibilityRole="button"
                accessibilityLabel={`${ax.label}: ${currentLabel}`}
                onPress={open}
                hitSlop={hitSlopFor(72, 30)}
                testID={`${prefix}-${ax.slug}`}
                style={[
                  styles.chip,
                  {
                    borderColor: active ? colors.accent : colors.hairline,
                    backgroundColor: active ? colors.accentSoft : 'transparent',
                  },
                ]}
              >
                <Glyph name={ax.icon} size={13} color={active ? 'accent' : 'inkMuted'} />
                <Txt
                  variant="caption"
                  color={active ? 'accent' : 'inkSecondary'}
                  numberOfLines={1}
                  style={styles.chipText}
                >
                  {active ? `${ax.label}: ${currentLabel}` : ax.label}
                </Txt>
                {!unlocked && !active ? <Glyph name="lock" size={11} color="inkMuted" /> : null}
              </Press>
            )}
          />
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: space.xs,
    paddingTop: space.xs,
  },
  chip: {
    height: 30,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: space.sm,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  chipText: { flexShrink: 1 },
});
