// Compact Help card (title, 2-line body, `View cue types`) over a modal that holds the Gimmick
// Guide generated from the bundled starter blueprints: one row per blueprint (glyph, genre,
// tagline). Adding a blueprint adds a row.
import { STARTER_BLUEPRINT_LIST } from '@kn/engines/blueprints';
import { useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { engineGlyph } from '../gimmicks/engine-look.ts';
import { useI18n } from '../i18n/I18nProvider.tsx';
import type { StringKey, Translate } from '../i18n/i18n.ts';
import { en } from '../i18n/strings-en.ts';
import { CardGroup } from '../ui/CardGroup.tsx';
import { Glyph } from '../ui/Glyph.tsx';
import { ActionButton } from '../ui/ActionButton.tsx';
import { Sheet } from '../ui/Sheet.tsx';
import { Txt } from '../ui/Txt.tsx';
import { space } from '../ui/tokens.ts';

const label = (s: string): string =>
  s
    .split('-')
    .map((w) => (w === 'litrpg' ? 'LitRPG' : w.charAt(0).toUpperCase() + w.slice(1)))
    .join(' ');

/** Translated genre / engine label when the dictionary has one, else the title-cased id. */
const localized = (t: Translate, key: string, id: string): string =>
  key in en ? t(key as StringKey) : label(id);

/** Compact summary card; the full per-blueprint list opens in a modal. */
export function GimmickGuideSection(): ReactNode {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  return (
    <View style={styles.section} testID="help-gimmick-guide">
      <CardGroup>
        <View style={styles.summary}>
          <Txt variant="bodyStrong">{t('help.cues.title')}</Txt>
          <Txt variant="meta" color="inkSecondary">
            {t('help.cues.body')}
          </Txt>
          <ActionButton
            label={t('help.cues.button')}
            variant="secondary"
            compact
            onPress={() => setOpen(true)}
            testID="help-view-cue-types"
            style={styles.button}
          />
        </View>
      </CardGroup>
      <Sheet
        visible={open}
        title={t('help.cues.title')}
        onClose={() => setOpen(false)}
        testID="help-cue-types"
      >
        <GuideRows />
      </Sheet>
    </View>
  );
}

function GuideRows(): ReactNode {
  const { t } = useI18n();
  return (
    <CardGroup>
      {STARTER_BLUEPRINT_LIST.map((bp) => (
        <View key={bp.id} style={styles.row} testID={`help-module-${bp.id}`}>
          <Glyph name={engineGlyph(bp.engine)} size={20} color="accent" />
          <View style={styles.text}>
            <Txt variant="bodyStrong">{bp.name}</Txt>
            <Txt variant="caption" color="inkMuted">
              {`${localized(t, `catalog.genre.${bp.genre}`, bp.genre)} · ${localized(t, `engine.${bp.engine}`, bp.engine)}`}
            </Txt>
            <Txt variant="meta" color="inkSecondary">
              {bp.tagline}
            </Txt>
          </View>
        </View>
      ))}
    </CardGroup>
  );
}

const styles = StyleSheet.create({
  section: { gap: space.xs },
  summary: { padding: space.md, gap: space.xs },
  button: { alignSelf: 'flex-start' },
  row: { flexDirection: 'row', gap: space.sm, padding: space.md },
  text: { flex: 1, gap: 2 },
});
