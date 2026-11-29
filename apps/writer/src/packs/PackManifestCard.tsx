// Settings › Publishing › Gimmick packs: the optional https pack manifest URL. Empty by default,
// so the Writer never makes an unsolicited network request for packs.
import { useEffect, useState, type ReactNode } from 'react';
import { View } from 'react-native';
import { useI18n } from '../i18n/I18nProvider.tsx';
import { isManifestUrl, loadSettings, saveSettings } from '../settings/app-settings.ts';
import { useRepository } from '../store/context.tsx';
import { ActionButton } from '../ui/ActionButton.tsx';
import { CardGroup } from '../ui/CardGroup.tsx';
import { Field } from '../ui/Field.tsx';
import { SectionLabel } from '../ui/Page.tsx';
import { Txt } from '../ui/Txt.tsx';
import { space } from '../ui/tokens.ts';

export function PackManifestCard(): ReactNode {
  const repo = useRepository();
  const { t } = useI18n();
  const [url, setUrl] = useState('');
  const [note, setNote] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    void loadSettings(repo).then((s) => live && setUrl(s.packManifestUrl));
    return () => {
      live = false;
    };
  }, [repo]);
  const valid = isManifestUrl(url);
  const save = async (): Promise<void> => {
    await saveSettings(repo, { packManifestUrl: url.trim() });
    setNote(t('common.saved'));
  };
  return (
    <>
      <SectionLabel>{t('settings.packManifest')}</SectionLabel>
      <CardGroup testID="card-pack-manifest">
        <View style={{ gap: space.sm, padding: space.md }}>
          <Field
            label={t('settings.packManifestUrl')}
            value={url}
            onChangeText={(v) => {
              setUrl(v);
              setNote(null);
            }}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
            placeholder="https://"
            error={valid ? null : t('settings.packManifestError')}
            hint={t('settings.packManifestHint')}
            testID="settings-pack-manifest-url"
          />
          {note ? (
            <Txt variant="meta" color="inkSecondary">
              {note}
            </Txt>
          ) : null}
          <View style={{ flexDirection: 'row' }}>
            <ActionButton
              label={t('common.save')}
              disabled={!valid}
              onPress={() => void save()}
              testID="settings-pack-manifest-save"
            />
          </View>
        </View>
      </CardGroup>
    </>
  );
}
