// Book Studio › Details: title, author, section name, and reading accent.
// Every change autosaves (debounced) — there is no Save button.
import type { NovelManifest, SectionLabel } from '@kn/core';
import { router } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import { useRepoQuery, useRepository } from '../store/context.tsx';
import { ValidationError } from '../store/errors.ts';
import { useI18n } from '../i18n/I18nProvider.tsx';
import { routes } from '../routes.ts';
import { Field } from '../ui/Field.tsx';
import { ListRow, Page, SectionLabel as Label } from '../ui/Page.tsx';
import { SegmentControl, type SegmentOption } from '../ui/SegmentControl.tsx';
import { Txt } from '../ui/Txt.tsx';
import { AccentPicker } from './AccentPicker.tsx';
import { SECTION_LABELS } from './section-labels.ts';
import { useAutosave } from './use-autosave.ts';

export function BookDetailsTab({ novelId }: { novelId: string }): ReactNode {
  const repo = useRepository();
  const { t } = useI18n();
  const options: readonly SegmentOption<SectionLabel>[] = SECTION_LABELS.map((l) => ({
    value: l,
    label: t(`section.${l}`),
  }));
  const { data: novel } = useRepoQuery(`novel-settings:${novelId}`, (r) => r.requireNovel(novelId));
  const [draft, setDraft] = useState<NovelManifest | null>(null);
  const [errors, setErrors] = useState<string[]>([]);

  useEffect(() => {
    if (novel && !draft) setDraft(novel);
  }, [novel, draft]);

  const autosave = useAutosave<NovelManifest>((next) => {
    void (async () => {
      try {
        const stored = await repo.getNovel(next.id);
        await repo.saveNovel({
          ...next,
          ...(stored && stored.visualDna !== undefined ? { visualDna: stored.visualDna } : {}),
          title: next.title.trim(),
          author: next.author.trim(),
        });
        setErrors([]);
      } catch (err) {
        setErrors(
          err instanceof ValidationError
            ? err.errors
            : [err instanceof Error ? err.message : t('common.couldNotSave')],
        );
      }
    })();
  });

  if (!draft || !novel) return <Page />;

  const edit = (next: NovelManifest): void => {
    setDraft(next);
    if (next.title.trim() && next.author.trim()) autosave.push(next);
    else autosave.cancel();
  };
  const patch = (p: Partial<NovelManifest>): void => edit({ ...draft, ...p });

  const setAccent = (accent: string | undefined): void => {
    const theme = Object.fromEntries(Object.entries(draft.theme).filter(([k]) => k !== '--accent'));
    patch({ theme: accent ? { ...theme, '--accent': accent } : theme });
  };

  return (
    <Page testID="book-details">
      <Label>{t('novel.details')}</Label>
      <Field
        label={t('novel.title')}
        value={draft.title}
        onChangeText={(title) => patch({ title })}
        serif
      />
      <Field
        label={t('novel.subtitle')}
        value={draft.subtitle ?? ''}
        onChangeText={(v) => {
          const rest: NovelManifest = { ...draft };
          delete rest.subtitle;
          edit(v ? { ...rest, subtitle: v } : rest);
        }}
      />
      <Field
        label={t('novel.author')}
        value={draft.author}
        onChangeText={(author) => patch({ author })}
      />
      <SegmentControl
        options={options}
        value={draft.sectionLabel}
        onChange={(sectionLabel: SectionLabel) => patch({ sectionLabel })}
        accessibilityLabel={t('novel.sectionName')}
        testID="section-label"
      />
      <Label>{t('novel.readingTheme')}</Label>
      <AccentPicker value={draft.theme['--accent']} onChange={setAccent} />
      <Label>{t('novel.insights')}</Label>
      <ListRow
        icon="trending-up"
        title={t('novel.growth')}
        last
        testID="novel-growth"
        onPress={() => router.push(routes.growth(`novel:${novelId}`))}
      />
      {errors.map((e) => (
        <Txt key={e} variant="body" color="danger">
          {e}
        </Txt>
      ))}
    </Page>
  );
}
