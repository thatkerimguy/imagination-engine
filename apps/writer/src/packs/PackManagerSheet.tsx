// Gimmick Packs sheet (opened from the Cue Picker header): every installed Ed25519-verified genre
// pack with its count, version and source, plus the optional "Check for packs" R2 flow.
import type { PackManifestEntry } from '@kn/core/gimmicks/packs';
import type { ReactNode } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { InstalledPack } from '../db/catalog-repo.ts';
import { useI18n } from '../i18n/I18nProvider.tsx';
import type { StringKey } from '../i18n/i18n.ts';
import { ActionButton } from '../ui/ActionButton.tsx';
import { IconBtn } from '../ui/IconBtn.tsx';
import { Txt } from '../ui/Txt.tsx';
import { radius, space, withAlpha } from '../ui/tokens.ts';
import { useTheme } from '../ui/theme.tsx';
import { usePacks } from './use-packs.ts';

export function PackManagerSheet(p: {
  visible: boolean;
  onClose(): void;
  onChanged?(): void;
}): ReactNode {
  const { t } = useI18n();
  const { colors, dark } = useTheme();
  const insets = useSafeAreaInsets();
  const s = usePacks(p.visible, p.onChanged);
  const busy = s.status.kind === 'busy';
  const note =
    s.status.kind === 'busy'
      ? t(s.status.label)
      : s.status.kind === 'note'
        ? t(s.status.key, {
            ...s.status.vars,
            ...(typeof s.status.vars?.reason === 'string'
              ? { reason: t(s.status.vars.reason as StringKey) }
              : {}),
          })
        : null;

  const badge = (label: string, accent: boolean): ReactNode => (
    <View
      style={[
        styles.badge,
        { borderColor: accent ? colors.accent : colors.hairline },
        accent ? { backgroundColor: colors.accentSoft } : null,
      ]}
    >
      <Txt variant="meta" color={accent ? 'accent' : 'inkSecondary'} numberOfLines={1}>
        {label}
      </Txt>
    </View>
  );

  const row = (pk: InstalledPack): ReactNode => (
    <View
      key={pk.id}
      style={[styles.row, { borderColor: colors.hairline }]}
      testID={`pack-${pk.id}`}
    >
      <View style={styles.rowText}>
        <Txt variant="bodyStrong" numberOfLines={1}>
          {pk.title}
        </Txt>
        <Txt variant="meta" color="inkSecondary" numberOfLines={1}>
          {[
            pk.category ? t(`packs.cat.${pk.category}` as StringKey) : null,
            t('packs.row', { n: pk.count, version: pk.version }),
          ]
            .filter(Boolean)
            .join(' · ')}
        </Txt>
        <View style={styles.badges}>
          {badge(pk.verified ? t('packs.verified') : t('packs.unverified'), pk.verified)}
          {pk.source !== 'legacy'
            ? badge(t(pk.source === 'downloaded' ? 'packs.downloaded' : 'packs.bundled'), false)
            : null}
        </View>
      </View>
      {pk.source === 'downloaded' ? (
        <IconBtn
          icon="trash-2"
          accessibilityLabel={t('packs.removeA11y', { title: pk.title })}
          onPress={() => void s.remove(pk.id)}
          testID={`pack-remove-${pk.id}`}
        />
      ) : null}
    </View>
  );

  const offer = (e: PackManifestEntry): ReactNode => (
    <View key={e.packId} style={[styles.row, { borderColor: colors.hairline }]}>
      <View style={styles.rowText}>
        <Txt variant="bodyStrong" numberOfLines={1}>
          {e.title}
        </Txt>
        <Txt variant="meta" color="inkSecondary" numberOfLines={1}>
          {t('packs.row', { n: e.count, version: e.version })}
        </Txt>
      </View>
      <ActionButton
        label={t('packs.install')}
        disabled={busy}
        onPress={() => void s.install(e)}
        testID={`pack-install-${e.packId}`}
      />
    </View>
  );

  return (
    <Modal visible={p.visible} transparent animationType="slide" onRequestClose={p.onClose}>
      <View style={styles.root}>
        <Pressable
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: withAlpha(colors.scrim, dark ? 0.5 : 0.28) },
          ]}
          onPress={p.onClose}
          accessibilityRole="button"
          accessibilityLabel={t('packs.close')}
          focusable={false}
        />
        <View
          style={[
            styles.sheet,
            { backgroundColor: colors.surface, paddingBottom: Math.max(insets.bottom, space.sm) },
          ]}
          testID="packs-sheet"
        >
          <View style={styles.header}>
            <View style={styles.title}>
              <Txt variant="heading" numberOfLines={1} accessibilityRole="header">
                {t('packs.title')}
              </Txt>
              <Txt variant="meta" color="inkSecondary" numberOfLines={1} testID="packs-summary">
                {t('packs.summary', { packs: s.packs.length, n: s.total })}
              </Txt>
            </View>
            <IconBtn
              icon="x"
              accessibilityLabel={t('packs.close')}
              onPress={p.onClose}
              testID="packs-close"
            />
          </View>
          <ScrollView contentContainerStyle={styles.body}>
            {s.packs.map(row)}
            {s.available.map(offer)}
            <View style={styles.actions}>
              <ActionButton
                variant="ghost"
                label={busy ? t('packs.checking') : t('packs.check')}
                disabled={busy}
                onPress={() => void s.check()}
                testID="packs-check"
              />
            </View>
            {note ? (
              <Txt variant="meta" color="inkSecondary" testID="packs-note">
                {note}
              </Txt>
            ) : null}
            <Txt variant="meta" color="inkSecondary">
              {t('packs.footer')}
            </Txt>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: 'flex-end' },
  sheet: {
    maxHeight: '88%',
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    paddingTop: space.xs,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: space.lg,
    paddingRight: space.xxs,
  },
  title: { flex: 1, gap: 1 },
  body: { paddingHorizontal: space.lg, paddingBottom: space.md, gap: space.sm },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    paddingVertical: space.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  rowText: { flex: 1, gap: 2, minWidth: 0 },
  badges: { flexDirection: 'row', gap: space.xs, marginTop: 2 },
  badge: {
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: space.xs,
    paddingVertical: 1,
  },
  actions: { flexDirection: 'row', paddingTop: space.xs },
});
