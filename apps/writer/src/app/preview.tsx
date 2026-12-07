// Live Preview: the real apps/reader in a WebView (iframe on web), fed the unsaved draft.
// Chrome stays calm and minimal: ← Back · Chapter Title · Restart · Aa (tier/theme/font live in Aa).
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { StatusBar } from 'expo-status-bar';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useI18n } from '../i18n/I18nProvider.tsx';
import { PreviewBanner } from '../preview/PreviewBanner.tsx';
import { PreviewFrame } from '../preview/PreviewFrame';
import type { PreviewFrameHandle } from '../preview/frame-types.ts';
import {
  a11yMessage,
  lifecycleMessage,
  recordMessage,
  settingsMessage,
  type PreviewTier,
  type ReaderMessage,
} from '../preview/protocol.ts';
import { PreviewStartPill } from '../editor/PreviewSplit.tsx';
import { RecordWrap } from '../preview/RecordStage.tsx';
import { useForeground, useReduceMotion } from '../preview/use-host-signals.ts';
import { useNativeShake } from '../preview/use-native-shake.ts';
import { usePreviewPayload } from '../preview/use-preview-payload.ts';
import { useRepository } from '../store/context.tsx';
import { saveSettings } from '../settings/app-settings.ts';
import { routes } from '../routes.ts';
import { MIN_TOUCH } from '../ui/a11y.ts';
import { IconBtn } from '../ui/IconBtn.tsx';
import { EmptyState } from '../ui/Page.tsx';
import { Press } from '../ui/Press.tsx';
import { Txt } from '../ui/Txt.tsx';
import { THEATER_BG, THEATER_THEME } from '../ui/theater.ts';
import { useNavigationBarStyle } from '../ui/system-bars.ts';
import { space } from '../ui/tokens.ts';
import { makeStyles, ThemeOverride } from '../ui/theme.tsx';

type Status = 'connecting' | 'live' | 'unreachable' | 'rejected';
const READY_TIMEOUT_MS = 8000;

// Rendered under THEATER_THEME, so `t` is the fixed dark surround on Day themes too.
const useStyles = makeStyles((t) => ({
  screen: { flex: 1, backgroundColor: t.colors.canvas },
  headerActions: { flexDirection: 'row', alignItems: 'center' },
  aaBtn: {
    minWidth: MIN_TOUCH,
    height: MIN_TOUCH,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.xs,
  },
  aaText: { fontSize: 16, fontWeight: '600', letterSpacing: 0.2 },
}));

/** The dark theater surround applies to the header, tier bar and status line alike. */
export default function PreviewScreen(): ReactNode {
  useNavigationBarStyle(false);
  return (
    <ThemeOverride theme={THEATER_THEME}>
      <StatusBar style="light" />
      <PreviewBody />
    </ThemeOverride>
  );
}

function PreviewBody(): ReactNode {
  const p = useLocalSearchParams<{
    novel: string;
    season: string;
    chapter: string;
    block?: string;
    /** `9x16`: Record Mode (RecordStage). */
    record?: string;
  }>();
  const repo = useRepository();
  const { t } = useI18n();
  const { data, loading, reload } = usePreviewPayload(p.novel, p.season, p.chapter, p.block);
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const frame = useRef<PreviewFrameHandle>(null);
  const [tier] = useState<PreviewTier>('auto');
  const [session, setSession] = useState(0);
  const [status, setStatus] = useState<Status>('connecting');
  const [detail, setDetail] = useState('');
  const [pillHidden, setPillHidden] = useState(false);
  const recording = p.record === '9x16';
  const [chrome, setChrome] = useState(true);
  const showChrome = !recording || chrome;
  const payload = data?.ok ? data.payload : null;
  const foreground = useForeground();
  const reducedMotion = useReduceMotion();
  /** Last block the reader reported; replayed after a tier switch or a renderer remount. */
  const position = useRef<string | undefined>(undefined);
  useNativeShake(status === 'live', () => frame.current?.triggerShake());

  const send = useCallback(
    (t: PreviewTier) => payload && frame.current?.send(payload.build(t, position.current)),
    [payload],
  );

  // Background/blur pauses reader audio, RAF loops and sensors; OS reduce-motion forces 'reduced'.
  useEffect(() => frame.current?.send(lifecycleMessage(foreground)), [foreground]);
  useEffect(() => frame.current?.send(a11yMessage(reducedMotion)), [reducedMotion]);

  useEffect(() => {
    setStatus('connecting');
    const timer = setTimeout(() => {
      setStatus((s) => (s === 'connecting' ? 'unreachable' : s));
      setDetail((d) => d || 'No answer from the reader preview.');
    }, READY_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [session, payload?.url]);

  const onMessage = (msg: ReaderMessage): void => {
    if (msg.type === 'kn-preview-ready') {
      // Also the replay path after a renderer crash remount (see PreviewFrame / recovery.ts).
      frame.current?.send(a11yMessage(reducedMotion));
      frame.current?.send(lifecycleMessage(foreground));
      if (recording) frame.current?.send(recordMessage(true));
      send(tier);
    } else if (msg.type === 'kn-preview-position') position.current = msg.blockId;
    else if (msg.type === 'kn-preview-rendered') setStatus('live');
    else {
      setStatus('rejected');
      setDetail(msg.errors.slice(0, 3).join('\n'));
    }
  };

  const restart = (): void => {
    position.current = undefined;
    setDetail('');
    setSession((n) => n + 1);
    reload();
  };

  /** Restarts from block 0: the route param is dropped, so the payload is rebuilt without a start. */
  const restartFromStart = (): void => {
    position.current = undefined;
    setPillHidden(true);
    setDetail('');
    setSession((n) => n + 1);
    router.setParams({ block: '' });
  };

  const openAa = (): void => {
    frame.current?.send(settingsMessage());
  };

  const header = (
    <Stack.Screen
      options={{
        title: payload?.chapterTitle || t('nav.preview'),
        headerShown: showChrome,
        headerStyle: { backgroundColor: THEATER_BG },
        headerRight: () => (
          <View style={styles.headerActions}>
            <IconBtn
              icon="refresh-cw"
              accessibilityLabel="Restart preview"
              testID="preview-restart"
              onPress={restart}
            />
            <Press
              onPress={openAa}
              accessibilityRole="button"
              accessibilityLabel={t('preview.settings')}
              testID="preview-settings"
              style={styles.aaBtn}
            >
              <Txt variant="bodyStrong" style={styles.aaText}>
                Aa
              </Txt>
            </Press>
          </View>
        ),
      }}
    />
  );
  if (loading) return <View style={styles.screen}>{header}</View>;
  if (!data?.ok) {
    return (
      <View style={styles.screen}>
        {header}
        <EmptyState title="Nothing to preview yet" body={data?.errors.join('\n')} />
      </View>
    );
  }
  const { url, html, htmlError, readerUrl } = data.payload;
  const offline = data.payload.mode === 'offline';
  const switchOffline = async (): Promise<void> => {
    await saveSettings(repo, { previewMode: 'offline' });
    setDetail('');
    setSession((n) => n + 1);
    reload();
  };
  const openSettings = (): void => router.push(routes.settingsPublishing);
  const problem = offline
    ? htmlError !== null || status === 'rejected' || status === 'unreachable'
    : !url || status === 'rejected' || status === 'unreachable';
  const banner = !problem
    ? null
    : status === 'rejected'
      ? { title: 'The reader rejected this draft', body: detail }
      : offline
        ? {
            title: 'The built-in reader could not start',
            body: `${htmlError ?? detail} Try again, or restart the app.`,
          }
        : {
            title: !url ? 'The reader URL is not valid' : 'Reader preview unreachable',
            body: `Tried ${readerUrl}. Start the reader (pnpm dev) or point the writer at a reachable reader URL. ${detail}`,
          };

  return (
    // Edge-to-edge: keep the reader WebView above the gesture / 3-button navigation bar.
    <View style={[styles.screen, { paddingBottom: insets.bottom }]} testID="preview-screen">
      {header}
      <StatusBar style="light" hidden={!showChrome} />
      {p.block && !pillHidden && !recording ? (
        <PreviewStartPill onRestart={restartFromStart} onDismiss={() => setPillHidden(true)} />
      ) : null}
      {banner ? (
        <PreviewBanner
          title={banner.title}
          body={banner.body}
          onRetry={restart}
          {...(offline
            ? {}
            : { onSwitchOffline: () => void switchOffline(), onChangeUrl: openSettings })}
        />
      ) : null}
      {html || url ? (
        <RecordWrap recording={recording} chrome={chrome} onChrome={setChrome}>
          <PreviewFrame
            key={`${session}:${html ? 'offline' : url}`}
            ref={frame}
            {...(html ? { html } : url ? { url } : {})}
            onMessage={onMessage}
            onLoadError={(d) => {
              setDetail(d);
              setStatus('unreachable');
            }}
          />
        </RecordWrap>
      ) : null}
    </View>
  );
}
