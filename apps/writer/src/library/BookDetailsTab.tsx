// Book Studio › Details: title, author, section name, accent, workspace mode and gimmick modules.
// Every change autosaves (debounced) — there is no Save button.
import type { NovelManifest, SectionLabel } from '@kn/core';
import { router } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import { View } from 'react-native';
import { writerModules } from '../modules/registry.ts';
import { useRepoQuery, useRepository } from '../store/context.tsx';
import { ValidationError } from '../store/errors.ts';
import type { NovelRepository } from '../store/repository.ts';
import { useI18n } from '../i18n/I18nProvider.tsx';
import { routes } from '../routes.ts';
import { Field } from '../ui/Field.tsx';
import { ListRow, Page, SectionLabel as Label } from '../ui/Page.tsx';
import { SegmentControl, type SegmentOption } from '../ui/SegmentControl.tsx';
import { Txt } from '../ui/Txt.tsx';
import { ModePicker } from '../workspace/ModePicker.tsx';
import { workspaceCapabilities } from '../workspace/mode-policy.ts';
import { AccentPicker } from './AccentPicker.tsx';
import { ModuleToggleRow } from './ModuleToggleRow.tsx';
import { SECTION_LABELS } from './section-labels.ts';
import { useAutosave } from './use-autosave.ts';

/** How many blocks in this novel's chapters use each module id. */
async function moduleUsage(repo: NovelRepository, novelId: string): Promise<Map<string, number>> {
  const counts = new Map<string, number>();
  for (const season of await repo.listSeasons(novelId)) {
    for (const chapter of await repo.listChapters(novelId, season.id)) {
      for (const b of chapter.blocks) {
        if (b.kind === 'module') counts.set(b.moduleId, (counts.get(b.moduleId) ?? 0) + 1);
      }
    }
  }
  return counts;
}

export function BookDetailsTab({ novelId }: { novelId: string }): ReactNode {
  const repo = useRepository();
  const { t } = useI18n();
  const options: readonly SegmentOption<SectionLabel>[] = SECTION_LABELS.map((l) => ({
    value: l,
    label: t(`section.${l}`),
  }));
  const { data } = useRepoQuery(`novel-settings:${novelId}`, async (r) => ({
    novel: await r.requireNovel(novelId),
    usage: await moduleUsage(r, novelId),
    mode: await r.getWorkspaceMode(novelId),
  }));
  const [draft, setDraft] = useState<NovelManifest | null>(null);
  const [errors, setErrors] = useState<string[]>([]);

  // Seed the editable copy once; later repository writes must not clobber in-flight edits.
  useEffect(() => {
    if (data && !draft) setDraft(data.novel);
  }, [data, draft]);

  const autosave = useAutosave<NovelManifest>((next) => {
    void (async () => {
      try {
        // Visual DNA is written by the Look tab: keep the stored value so this save never reverts it.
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

  if (!draft || !data) return <Page />;

  const edit = (next: NovelManifest): void => {
    setDraft(next);
    // Title and author are required: hold the save until both are filled in.
    if (next.title.trim() && next.author.trim()) autosave.push(next);
    else autosave.cancel();
  };
  const patch = (p: Partial<NovelManifest>): void => edit({ ...draft, ...p });

  const setAccent = (accent: string | undefined): void => {
    const theme = Object.fromEntries(Object.entries(draft.theme).filter(([k]) => k !== '--accent'));
    patch({ theme: accent ? { ...theme, '--accent': accent } : theme });
  };

  const toggle = (id: string, on: boolean): void => {
    const set = new Set(draft.enabledModules);
    if (on) set.add(id);
    else set.delete(id);
    const known = writerModules.map((m) => m.meta.id).filter((x) => set.has(x));
    const unknown = draft.enabledModules.filter((x) => set.has(x) && !known.includes(x));
    patch({ enabledModules: [...known, ...unknown] });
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
      <Label>{t('novel.workspaceMode')}</Label>
      <ModePicker
        value={data.mode}
        onChange={(m) => void repo.setWorkspaceMode(novelId, m)}
        testID="settings-mode"
      />
      {workspaceCapabilities(data.mode).modulesSettings ? (
        <>
          <Label>{t('novel.modules')}</Label>
          <View>
            {writerModules.map((m) => (
              <ModuleToggleRow
                key={m.meta.id}
                module={m}
                enabled={draft.enabledModules.includes(m.meta.id)}
                usedBy={data.usage.get(m.meta.id) ?? 0}
                onChange={(on) => toggle(m.meta.id, on)}
              />
            ))}
          </View>
        </>
      ) : (
        <Txt variant="meta" color="inkSecondary" testID="settings-modules-hidden-note">
          {t('novel.modulesHint')}
        </Txt>
      )}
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
