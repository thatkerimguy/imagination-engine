import type { NativeStackHeaderProps } from 'expo-router/native-stack';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, type ReactNode } from 'react';
import { Platform, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { BillingProvider } from '../billing/BillingProvider.tsx';
import { FolioNavRail } from '../components/FolioNavRail.tsx';
import { FolioTabBar } from '../components/FolioTabBar.tsx';
import { ensureCatalogSeeded } from '../gimmicks/catalog-seed.ts';
import { useCrashReporting } from '../observability/reporter.ts';
import { LockGate } from '../security/LockGate.tsx';
import { I18nProvider, useI18n } from '../i18n/I18nProvider.tsx';
import { recordActiveDayAsync } from '../settings/review-request';
import { RepositoryProvider, useRepository } from '../store/context.tsx';
import { ConfirmProvider } from '../ui/ConfirmDialog.tsx';
import { MotionProviders } from '../ui/MotionProviders';
import { ThemeProvider, useTheme } from '../ui/theme.tsx';
import { THEATER_BG } from '../ui/theater.ts';
import { StackTopBar } from '../ui/TopBar.tsx';
import { usesRail } from '../ui/layout-class.ts';
import { useLayoutClass } from '../ui/use-layout-class.ts';
import { runAfterInteractions } from '../ui/after-interactions.ts';
import { useNavigationBarStyle } from '../ui/system-bars.ts';
import { useReduceMotion } from '../ui/use-reduce-motion.ts';
import { installWebFocusReset } from '../ui/web-focus.ts';

installWebFocusReset();

// Boot telemetry (OVERHAUL-07A): ms since this module evaluated, one line each, logged once.
const BOOT_T0 = Date.now();
let paintLogged = false;
const bootMs = (): number => Date.now() - BOOT_T0;
const logFirstPaint = (): void => {
  if (paintLogged) return;
  paintLogged = true;
  console.info(`[Boot] firstPaint=${bootMs()}ms`);
};

// Hoisted so React Navigation sees a stable header renderer and never remounts the chrome.
const renderHeader = (props: NativeStackHeaderProps): ReactNode => <StackTopBar {...props} />;

// Drill-down screens slide in from the right (iOS uses its native push curve); Android "Remove
// animations" / iOS Reduce Motion falls back to a calm cross-fade. Every screen paints the theme
// canvas so dark mode never flashes white mid-transition.
const PUSH = Platform.OS === 'ios' ? 'ios_from_right' : 'slide_from_right';

export default function RootLayout(): ReactNode {
  return (
    <MotionProviders>
      <SafeAreaProvider>
        <RepositoryProvider>
          <I18nProvider>
            <ThemeProvider>
              <ConfirmProvider>
                <LockGate>
                  <BillingProvider>
                    <ThemedStack />
                  </BillingProvider>
                </LockGate>
              </ConfirmProvider>
            </ThemeProvider>
          </I18nProvider>
        </RepositoryProvider>
      </SafeAreaProvider>
    </MotionProviders>
  );
}

function ThemedStack(): ReactNode {
  const { dark, colors } = useTheme();
  useNavigationBarStyle(!dark);
  useCrashReporting();
  const { t } = useI18n();
  const repo = useRepository();
  useEffect(() => {
    // ThemedStack only mounts once RepositoryProvider has opened and seeded the database.
    console.info(`[Boot] dbOpened=${bootMs()}ms`);
  }, []);
  useEffect(() => {
    void recordActiveDayAsync(repo);
  }, [repo]);
  // Quiet post-boot warm-up (RN 0.88 has no InteractionManager): verify + seed the signed packs once first paint settles, so Insert
  // Cue opens instantly. Same shared promise the Cue Picker awaits; full Ed25519 checks still run.
  useEffect(() => {
    const task = runAfterInteractions(() => {
      ensureCatalogSeeded(repo.db).catch((e: unknown) =>
        console.warn('[Packs] pre-warm failed', e),
      );
    });
    return () => task.cancel();
  }, [repo]);
  const rail = usesRail(useLayoutClass());
  const reduced = useReduceMotion();
  // The Stack keeps the same tree position in every layout class, so folding, unfolding or
  // rotating never remounts a screen (an open Chapter Editor keeps its draft and undo history).
  return (
    <View
      style={{ flex: 1, flexDirection: 'row', backgroundColor: colors.canvas }}
      onLayout={logFirstPaint}
    >
      <StatusBar style={dark ? 'light' : 'dark'} />
      {rail ? <FolioNavRail /> : null}
      <View style={{ flex: 1 }}>
        <Stack
          screenOptions={{
            header: renderHeader,
            contentStyle: { backgroundColor: colors.canvas },
            animation: reduced ? 'fade' : PUSH,
          }}
        >
          {/* Root tab shell: tabs switch inside RootTabsPager, never by a stack push. */}
          <Stack.Screen name="index" options={{ title: t('tab.library'), animation: 'none' }} />
          <Stack.Screen name="new-novel" options={{ title: t('nav.newNovel') }} />
          <Stack.Screen name="settings" options={{ title: '', animation: 'none' }} />
          <Stack.Screen name="settings-backup" options={{ title: t('settings.backupRow') }} />
          <Stack.Screen
            name="settings-publishing"
            options={{ title: t('settings.publishingRow') }}
          />
          <Stack.Screen name="novel/[novelId]/index" options={{ title: '' }} />
          <Stack.Screen
            name="novel/[novelId]/settings"
            options={{ title: t('novel.settingsTitle') }}
          />
          <Stack.Screen
            name="novel/[novelId]/chapter/[seasonId]/[chapterId]"
            options={{ title: t('kind.chapter') }}
          />
          <Stack.Screen
            name="preview"
            options={{
              title: t('nav.preview'),
              animation: reduced ? 'none' : 'fade',
              contentStyle: { backgroundColor: THEATER_BG },
            }}
          />
          <Stack.Screen name="appearance" options={{ title: t('nav.appearance') }} />
          <Stack.Screen name="growth" options={{ title: t('novel.growth') }} />
          <Stack.Screen name="folders/index" options={{ title: '', animation: 'none' }} />
          <Stack.Screen name="folders/[folderId]" options={{ title: '' }} />
          <Stack.Screen name="folders/note/[docId]" options={{ title: t('kind.note') }} />
          <Stack.Screen name="search" options={{ title: t('tab.search') }} />
          <Stack.Screen name="novel/[novelId]/compile" options={{ title: t('nav.compiler') }} />
          <Stack.Screen name="compile-folder" options={{ title: t('nav.compiler') }} />
          <Stack.Screen name="doctor" options={{ title: t('settings.doctor') }} />
          <Stack.Screen name="trash" options={{ title: t('nav.trash') }} />
          <Stack.Screen name="help" options={{ title: t('nav.help') }} />
          <Stack.Screen name="lock" options={{ title: t('settings.lock') }} />
          <Stack.Screen name="open" options={{ title: '' }} />
        </Stack>
        <FolioTabBar />
      </View>
    </View>
  );
}
