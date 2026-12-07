// OVERHAUL-08A: the one Studio Unlock sheet. Plain price, three concrete bullets, inline
// status, and Unlock / Restore CTAs. Mounted once inside BillingProvider.
import type { ReactNode } from 'react';
import { View } from 'react-native';
import { useI18n } from '../i18n/I18nProvider.tsx';
import type { StringKey } from '../i18n/strings-en.ts';
import { ActionButton } from '../ui/ActionButton.tsx';
import { Glyph, type GlyphName } from '../ui/Glyph.tsx';
import { Sheet } from '../ui/Sheet.tsx';
import { Txt } from '../ui/Txt.tsx';
import { radius, space } from '../ui/tokens.ts';
import { makeStyles, useTheme } from '../ui/theme.tsx';
import type { BillingError, BillingNotice } from './billing-types.ts';
import { FALLBACK_STUDIO_PRICE } from './entitlement.ts';
import { useBilling } from './BillingProvider.tsx';

const BULLETS: readonly { key: StringKey; icon: GlyphName }[] = [
  { key: 'billing.bulletStyles', icon: 'check' },
  { key: 'billing.bulletEffects', icon: 'star' },
  { key: 'billing.bulletExports', icon: 'check' },
];

const NOTICE_KEY: Record<BillingNotice, StringKey> = {
  purchased: 'billing.notice.purchased',
  restored: 'billing.notice.restored',
  pending: 'billing.notice.pending',
  'not-owned': 'billing.notice.notOwned',
};
const ERROR_KEY: Record<BillingError, StringKey> = {
  unavailable: 'billing.error.unavailable',
  failed: 'billing.error.failed',
};

export function UpgradeSheet(): ReactNode {
  const b = useBilling();
  const { t } = useI18n();
  const s = useStyles();
  const price = b.localizedPrice || FALLBACK_STUDIO_PRICE;
  const restore = (
    <ActionButton
      label={t('billing.restoreCta')}
      variant="ghost"
      quiet
      disabled={b.busy}
      onPress={() => void b.restore()}
      testID="billing-restore"
    />
  );
  return (
    <Sheet
      visible={b.upgradeOpen}
      title={t('billing.sheetTitle')}
      subtitle={t('billing.sheetSub')}
      onClose={b.closeUpgrade}
      testID="upgrade-sheet"
    >
      {b.unlocked ? (
        <View style={s.active}>
          <Glyph name="check-circle" size={28} color="success" />
          <Txt variant="bodyStrong">{t('billing.activeTitle')}</Txt>
          <Txt variant="meta" color="inkSecondary" style={s.center}>
            {t('billing.activeSub')}
          </Txt>
          <Feedback notice={b.notice} error={b.error} />
          {restore}
        </View>
      ) : (
        <View style={s.stack}>
          <View style={s.priceRow}>
            <Txt variant="title">{price}</Txt>
            <View style={s.pill}>
              <Txt variant="caption" color="accent">
                {t('billing.oneTimeBadge')}
              </Txt>
            </View>
          </View>
          <View style={s.bullets}>
            {BULLETS.map((x) => (
              <View key={x.key} style={s.bullet}>
                <Glyph name={x.icon} size={16} color="accent" />
                <Txt variant="body" style={s.flex}>
                  {t(x.key)}
                </Txt>
              </View>
            ))}
          </View>
          <Feedback notice={b.notice} error={b.error} />
          <View style={s.ctas}>
            <ActionButton
              label={t('billing.unlockCta', { price })}
              icon="unlock"
              loading={b.busy}
              onPress={() => void b.purchase()}
              testID="billing-purchase"
            />
            {restore}
          </View>
        </View>
      )}
    </Sheet>
  );
}

function Feedback(p: { notice: BillingNotice | null; error: BillingError | null }): ReactNode {
  const { t } = useI18n();
  const { colors } = useTheme();
  const s = useStyles();
  if (!p.notice && !p.error) return null;
  const msg = p.error ? t(ERROR_KEY[p.error]) : p.notice ? t(NOTICE_KEY[p.notice]) : '';
  return (
    <View
      style={[s.feedback, { backgroundColor: p.error ? colors.dangerSoft : colors.surfaceTint }]}
      accessibilityLiveRegion="polite"
      testID="billing-feedback"
    >
      <Glyph
        name={p.error ? 'alert-circle' : 'info'}
        size={16}
        color={p.error ? 'danger' : 'ink'}
      />
      <Txt variant="meta" color={p.error ? 'danger' : 'ink'} style={s.flex}>
        {msg}
      </Txt>
    </View>
  );
}

const useStyles = makeStyles((th) => ({
  stack: { gap: space.lg },
  active: { alignItems: 'center', gap: space.xs, paddingVertical: space.md },
  center: { textAlign: 'center' },
  priceRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  pill: {
    paddingHorizontal: space.xs,
    paddingVertical: 2,
    borderRadius: radius.pill,
    backgroundColor: th.colors.accentSoft,
  },
  bullets: { gap: space.sm },
  bullet: { flexDirection: 'row', alignItems: 'flex-start', gap: space.sm },
  flex: { flex: 1 },
  feedback: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: space.xs,
    padding: space.sm,
    borderRadius: radius.sm,
  },
  ctas: { gap: space.xs },
}));
