// 1-tap preview drawer for a cue: the real offline reader rendering the one cue (Android) with the
// DNA-tinted silhouette as the instant fallback, what it is, a Replay action and an optional
// Insert. `<CueLivePreview>` mounts only while a blueprint is shown, so closing the drawer tears
// down the WebView and any WebGL stage; Cue Picker list cards never mount a WebView.
import type { GimmickBlueprint } from '@kn/core/gimmicks';
import type { BookVisualDna, ResolvedVisualDna } from '@kn/core/dna';
import { useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useBilling } from '../billing/BillingProvider.tsx';
import { isBlueprintUnlocked } from '../billing/entitlement.ts';
import { useI18n } from '../i18n/I18nProvider.tsx';
import type { StringKey } from '../i18n/i18n.ts';
import { ActionButton } from '../ui/ActionButton.tsx';
import { IconBtn } from '../ui/IconBtn.tsx';
import { Sheet } from '../ui/Sheet.tsx';
import { useTheme } from '../ui/theme.tsx';
import { Txt } from '../ui/Txt.tsx';
import { space } from '../ui/tokens.ts';
import type { CuePreviewTheme } from './cue-preview-doc.ts';
import { CueLivePreview } from './CueLivePreview';

export interface CuePreviewDrawerProps {
  blueprint: GimmickBlueprint | null;
  dna: BookVisualDna;
  look: ResolvedVisualDna;
  /** Author's edited props; null/undefined falls back to `blueprint.sampleProps`. */
  props?: Readonly<Record<string, unknown>> | null;
  /** Defaults to the Writer's current dark/light scheme. */
  theme?: CuePreviewTheme;
  onInsert?(bp: GimmickBlueprint): void;
  onClose(): void;
}

export function CuePreviewDrawer(p: CuePreviewDrawerProps): ReactNode {
  const { t } = useI18n();
  const { dark } = useTheme();
  const [replayKey, setReplayKey] = useState(0);
  const { unlocked } = useBilling();
  const bp = p.blueprint;
  const locked = bp !== null && !isBlueprintUnlocked(bp.id, unlocked);
  return (
    <Sheet
      visible={bp !== null}
      title={bp?.name ?? ''}
      subtitle={bp?.tagline}
      onClose={p.onClose}
      testID="cue-preview-drawer"
      headerAction={
        <IconBtn
          icon="rotate-ccw"
          accessibilityLabel={t('cue.replay')}
          onPress={() => setReplayKey((k) => k + 1)}
          testID="cue-preview-replay"
        />
      }
      footer={
        p.onInsert ? (
          <ActionButton
            label={locked ? t('billing.unlockToInsert') : t('picker.insert')}
            icon={locked ? 'lock' : 'plus'}
            onPress={() => bp && p.onInsert?.(bp)}
            testID="cue-preview-insert"
            style={styles.insert}
          />
        ) : undefined
      }
    >
      {bp ? (
        <View style={styles.body}>
          <CueLivePreview
            blueprint={bp}
            dna={p.dna}
            look={p.look}
            theme={p.theme ?? (dark ? 'dark' : 'light')}
            props={p.props ?? null}
            replayKey={replayKey}
          />
          <Txt variant="meta" color="inkSecondary">
            {t(`engine.${bp.engine}` as StringKey)}
          </Txt>
        </View>
      ) : null}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  body: { alignItems: 'center', gap: space.sm, paddingVertical: space.md },
  insert: { flex: 1 },
});
