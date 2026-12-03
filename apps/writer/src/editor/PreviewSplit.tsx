// Preview split pill: tap = smart start (selected block when mid-chapter), long-press or the
// compact ▾ caret = 2-item popover ("Preview from here" / "Preview from start").
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useI18n } from '../i18n/I18nProvider.tsx';
import { hitSlopFor } from '../ui/a11y.ts';
import { Glyph } from '../ui/Glyph.tsx';
import { IconBtn } from '../ui/IconBtn.tsx';
import { PopoverMenu } from '../ui/PopoverMenu.tsx';
import { Press, slop } from '../ui/Press.tsx';
import { Txt } from '../ui/Txt.tsx';
import { radius, space } from '../ui/tokens.ts';
import { makeStyles, useTheme } from '../ui/theme.tsx';

export interface PreviewSplitProps {
  onPreview(): void;
  /** Absent when nothing past block 0 is selected: the "from here" row is disabled. */
  onFromHere?(): void;
  onFromStart(): void;
}

export function PreviewSplit(p: PreviewSplitProps): ReactNode {
  const { colors } = useTheme();
  const { t } = useI18n();
  const tint = { backgroundColor: colors.accentSoft, borderColor: colors.accent };
  return (
    <PopoverMenu
      accessibilityLabel={t('preview.options')}
      testID="preview-options"
      items={[
        {
          label: t('preview.fromHere'),
          icon: 'crosshair',
          onPress: p.onFromHere ?? p.onPreview,
          disabled: !p.onFromHere,
          testID: 'preview-from-here',
        },
        {
          label: t('preview.fromStart'),
          icon: 'skip-back',
          onPress: p.onFromStart,
          testID: 'preview-from-start',
        },
      ]}
      renderTrigger={(open) => (
        <View style={styles.row}>
          <Press
            accessibilityRole="button"
            accessibilityLabel={t('nav.preview')}
            onPress={p.onPreview}
            onLongPress={open}
            hitSlop={hitSlopFor(70, 32)}
            testID="preview-button"
            style={[styles.main, tint]}
          >
            <Glyph name="play" size={14} color="accent" />
            <Txt variant="label" color="accent" numberOfLines={1}>
              {t('nav.preview')}
            </Txt>
          </Press>
          <Press
            accessibilityRole="button"
            accessibilityLabel={t('preview.options')}
            onPress={open}
            hitSlop={hitSlopFor(24, 32)}
            testID="preview-caret"
            style={[styles.caret, tint]}
          >
            <Glyph name="chevron-down" size={14} color="accent" />
          </Press>
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', marginHorizontal: 2 },
  main: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    height: 32,
    paddingHorizontal: 10,
    borderTopLeftRadius: radius.pill,
    borderBottomLeftRadius: radius.pill,
    borderWidth: 1,
  },
  caret: {
    height: 32,
    width: 24,
    alignItems: 'center',
    justifyContent: 'center',
    borderTopRightRadius: radius.pill,
    borderBottomRightRadius: radius.pill,
    borderWidth: 1,
    borderLeftWidth: 0,
  },
});

const usePill = makeStyles((th) => ({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
    gap: space.xs,
    marginTop: space.xs,
    paddingLeft: space.sm,
    paddingRight: space.xxs,
    borderRadius: radius.pill,
    backgroundColor: th.colors.surfaceElevated,
    borderWidth: 1,
    borderColor: th.colors.hairline,
    maxWidth: '94%',
  },
  text: { flexShrink: 1 },
  btn: { height: 28, justifyContent: 'center', paddingHorizontal: space.xs },
}));

/** Dismissible "Previewing from selected block · Restart from start" pill (Preview screen). */
export function PreviewStartPill(p: { onRestart(): void; onDismiss(): void }): ReactNode {
  const s = usePill();
  const { t } = useI18n();
  return (
    <View style={s.pill} testID="preview-from-selected">
      <Txt variant="caption" color="inkSecondary" style={s.text} numberOfLines={1}>
        {t('preview.fromSelected')}
      </Txt>
      <Press
        onPress={p.onRestart}
        accessibilityRole="button"
        accessibilityLabel={t('preview.restartFromStart')}
        hitSlop={slop(96, 28)}
        testID="preview-restart-from-start"
        style={s.btn}
      >
        <Txt variant="label" color="accent">
          {t('preview.restartFromStart')}
        </Txt>
      </Press>
      <IconBtn
        icon="x"
        size={14}
        box={28}
        accessibilityLabel={t('common.close')}
        onPress={p.onDismiss}
        testID="preview-pill-dismiss"
      />
    </View>
  );
}
