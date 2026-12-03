// Android Cue Live Preview: one KnReaderFrame (the offline split-chunk reader) rendering a 1-block
// document for the cue being edited. The DNA-tinted silhouette covers the frame while the WebView
// boots and stays as the fallback on load/render errors. The drawer unmounts this component on
// close, which tears down the native WebView (and any WebGL stage the engine mounted).
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { radiusDp } from '../dna/dna-look.ts';
import { useI18n } from '../i18n/I18nProvider.tsx';
import type { PreviewFrameHandle } from '../preview/frame-types.ts';
import { KnReaderFrame } from '../preview/KnReaderFrame.tsx';
import type { ReaderMessage } from '../preview/protocol.ts';
import { useTheme } from '../ui/theme.tsx';
import { Txt } from '../ui/Txt.tsx';
import { space } from '../ui/tokens.ts';
import { BlueprintSilhouette } from './BlueprintSilhouette.tsx';
import { cuePreviewPacket } from './cue-preview-doc.ts';
import type { CueLivePreviewProps } from './CueLivePreview.tsx';

export type { CueLivePreviewProps } from './CueLivePreview.tsx';

type Status = 'booting' | 'live' | 'failed';
const FRAME_HEIGHT = 320;

export function CueLivePreview(p: CueLivePreviewProps): ReactNode {
  const { t } = useI18n();
  const { colors } = useTheme();
  const frame = useRef<PreviewFrameHandle>(null);
  const ready = useRef(false);
  const [status, setStatus] = useState<Status>('booting');
  const [gen, setGen] = useState(0);
  // Latest inputs for the async `kn-preview-ready` callback without re-binding the frame.
  const latest = useRef(p);
  latest.current = p;

  const sendDoc = (): void => {
    const f = frame.current;
    if (!f || !ready.current) return;
    const packet = cuePreviewPacket(latest.current);
    f.send(packet.dna);
    f.send(packet.load);
  };

  // Replay re-sends the document into the live reader; after a failure it remounts the frame.
  const shownKey = useRef(p.replayKey);
  useEffect(() => {
    if (shownKey.current === p.replayKey) return;
    shownKey.current = p.replayKey;
    setStatus('booting');
    if (ready.current) return sendDoc();
    setGen((g) => g + 1);
  }, [p.replayKey]);

  const fail = (): void => {
    ready.current = false;
    setStatus('failed');
  };

  const onMessage = (msg: ReaderMessage): void => {
    if (msg.type === 'kn-preview-ready') {
      ready.current = true;
      sendDoc();
    } else if (msg.type === 'kn-preview-rendered') setStatus('live');
    else if (msg.type === 'kn-preview-error') fail();
  };

  const silhouette = (
    <BlueprintSilhouette
      engine={p.blueprint.engine}
      look={p.look}
      size={160}
      corner={radiusDp(p.dna.ornament.radius, 1.4)}
    />
  );
  if (status === 'failed') return silhouette;
  return (
    <View
      style={[styles.box, { backgroundColor: colors.canvas }]}
      testID="cue-live-preview"
      accessibilityLabel={p.blueprint.name}
    >
      <KnReaderFrame key={gen} ref={frame} onMessage={onMessage} onLoadError={fail} />
      {status === 'booting' ? (
        <View
          style={[styles.cover, { backgroundColor: colors.canvas }]}
          pointerEvents="none"
          testID="cue-live-preview-loading"
        >
          {silhouette}
          <Txt variant="meta" color="inkSecondary">
            {t('cue.previewLoading')}
          </Txt>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { alignSelf: 'stretch', height: FRAME_HEIGHT, overflow: 'hidden' },
  cover: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
  },
});
