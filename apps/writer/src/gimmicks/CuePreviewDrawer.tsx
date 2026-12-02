// 1-tap preview drawer for a catalog cue: a large DNA-tinted silhouette, what it is and an Insert
// action. Pure RN (the Cue Picker list never mounts a WebView).
import type { GimmickBlueprint } from '@kn/core/gimmicks';
import type { BookVisualDna, ResolvedVisualDna } from '@kn/core/dna';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { radiusDp } from '../dna/dna-look.ts';
import { useI18n } from '../i18n/I18nProvider.tsx';
import type { StringKey } from '../i18n/i18n.ts';
import { ActionButton } from '../ui/ActionButton.tsx';
import { Sheet } from '../ui/Sheet.tsx';
import { Txt } from '../ui/Txt.tsx';
import { space } from '../ui/tokens.ts';
import { BlueprintSilhouette } from './BlueprintSilhouette.tsx';

export interface CuePreviewDrawerProps {
  blueprint: GimmickBlueprint | null;
  dna: BookVisualDna;
  look: ResolvedVisualDna;
  onInsert?(bp: GimmickBlueprint): void;
  onClose(): void;
}

export function CuePreviewDrawer(p: CuePreviewDrawerProps): ReactNode {
  const { t } = useI18n();
  const bp = p.blueprint;
  return (
    <Sheet
      visible={bp !== null}
      title={bp?.name ?? ''}
      subtitle={bp?.tagline}
      onClose={p.onClose}
      testID="cue-preview-drawer"
      footer={
        p.onInsert ? (
          <ActionButton
            label={t('picker.insert')}
            icon="plus"
            onPress={() => bp && p.onInsert?.(bp)}
            testID="cue-preview-insert"
            style={styles.insert}
          />
        ) : undefined
      }
    >
      {bp ? (
        <View style={styles.body}>
          <BlueprintSilhouette
            engine={bp.engine}
            look={p.look}
            size={160}
            corner={radiusDp(p.dna.ornament.radius, 1.4)}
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
