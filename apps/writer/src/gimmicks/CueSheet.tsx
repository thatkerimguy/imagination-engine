// Edit sheet for a v1.0 cue: two-tier BlueprintForm in a Folio sheet with immediate preview
// access and Beat Stop toggle; Done saves valid props + beatStop to the block.
import type { ChapterDocument, CueBlock } from '@kn/core';
import { resolveVisualDna } from '@kn/core/dna';
import { useMemo, useRef, useState, type ReactNode } from 'react';
import { StyleSheet } from 'react-native';
import { dnaFromNovel } from '../dna/dna-store.ts';
import { useI18n } from '../i18n/I18nProvider.tsx';
import { replaceBlock } from '../store/chapter-ops.ts';
import { useRepoQuery } from '../store/context.tsx';
import { MIN_TOUCH } from '../ui/a11y.ts';
import { ActionButton } from '../ui/ActionButton.tsx';
import { Glyph } from '../ui/Glyph.tsx';
import { Sheet } from '../ui/Sheet.tsx';
import { useTheme } from '../ui/theme.tsx';
import { BlueprintForm } from './BlueprintForm.tsx';
import { CuePreviewDrawer } from './CuePreviewDrawer.tsx';
import { starterCueBlueprint } from './cue.ts';
import { useBlueprint } from './use-catalog.ts';

export function CueSheet(p: {
  block: CueBlock;
  novelId?: string;
  update(fn: (c: ChapterDocument) => ChapterDocument): void;
  onDone(): void;
}): ReactNode {
  const { t } = useI18n();
  const { dark } = useTheme();
  const id = p.block.blueprintId;
  const bp = useBlueprint(id, starterCueBlueprint(id));
  const { data: novel } = useRepoQuery(
    p.novelId ? `cue-dna:${p.novelId}` : 'cue-dna:none',
    (r) => (p.novelId ? r.requireNovel(p.novelId) : Promise.resolve(null)),
  );
  const dna = useMemo(() => dnaFromNovel(novel ?? { id: p.novelId ?? 'default' }), [novel, p.novelId]);
  const look = useMemo(() => resolveVisualDna(dna, dark ? 'dark' : 'light'), [dna, dark]);
  const latest = useRef<Record<string, unknown> | null>(null);
  const [valid, setValid] = useState(true);
  const [beatStop, setBeatStop] = useState(!!p.block.beatStop);
  // Snapshot of the edited props taken when the preview opens (null = closed).
  const [previewProps, setPreviewProps] = useState<Readonly<Record<string, unknown>> | null>(null);

  const done = (): void => {
    const props = latest.current ?? p.block.props;
    const beatChanged = beatStop !== !!p.block.beatStop;
    if (bp && (latest.current !== null || beatChanged)) {
      const next: CueBlock = {
        ...p.block,
        version: bp.version,
        props,
        ...(beatStop ? { beatStop: true } : { beatStop: undefined }),
      };
      p.update((c) => replaceBlock(c, next));
    }
    p.onDone();
  };
  return (
    <>
      <Sheet
        visible
        title={bp?.name ?? t('cue.unknown', { id })}
        subtitle={bp?.tagline}
        leading={<Glyph name="zap" size={20} color="accent" />}
        onClose={p.onDone}
        testID="cue-sheet"
        footer={
          <ActionButton
            label={t('form.done')}
            disabled={!valid}
            onPress={done}
            testID="cue-sheet-done"
            style={styles.done}
          />
        }
      >
        {bp ? (
          <>
            <ActionButton
              label={t('cue.preview')}
              variant="secondary"
              compact
              icon="eye"
              onPress={() => setPreviewProps(latest.current ?? p.block.props)}
              testID="cue-sheet-preview"
              style={styles.preview}
            />
            <BlueprintForm
              key={bp.id}
              blueprint={bp}
              initialProps={p.block.props}
              beatStop={beatStop}
              onToggleBeatStop={setBeatStop}
              onChange={(props) => {
                latest.current = props;
                setValid(props !== null);
              }}
            />
          </>
        ) : null}
      </Sheet>
      <CuePreviewDrawer
        blueprint={previewProps ? bp : null}
        dna={dna}
        look={look}
        props={previewProps}
        theme={dark ? 'dark' : 'light'}
        onClose={() => setPreviewProps(null)}
      />
    </>
  );
}

// Full-width primary footer action, at least 48 dp tall.
const styles = StyleSheet.create({
  done: { flex: 1, height: MIN_TOUCH },
  preview: { alignSelf: 'flex-start' },
});
