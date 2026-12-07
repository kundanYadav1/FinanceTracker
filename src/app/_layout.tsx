import { Fraunces_600SemiBold } from '@expo-google-fonts/fraunces';
import { Manrope_500Medium, Manrope_700Bold } from '@expo-google-fonts/manrope';
import { DarkTheme, DefaultTheme, ThemeProvider, useRouter } from 'expo-router';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useRef, useState } from 'react';
import { AppState, StyleSheet, useColorScheme, View } from 'react-native';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import { ApkUpdateSheet } from '@/components/apk-update-sheet';
import AppTabs from '@/components/app-tabs';
import { ErrorScreen } from '@/components/kosh/error-screen';
import { BottomSheet, Button, KText } from '@/components/kosh/kosh';
import { LockScreen } from '@/components/lock/LockScreen';
import { GuideHost } from '@/components/onboarding/GuideHost';
import { Colors } from '@/constants/theme';
import { shouldShowGuide } from '@/domain/onboarding/content';
import { useApkUpdate } from '@/hooks/use-apk-update';
import { useUpdateCheck } from '@/hooks/use-update-check';
import { registerNotificationTask } from '@/services/notifications/background';
import {
  configureNotificationHandler,
  refreshNotifications,
  requestPermission,
} from '@/services/notifications/scheduler';
import { initAnalytics } from '@/services/analytics/analytics';
import { purgeStaleExports } from '@/services/data/exportService';
import { useAppStore } from '@/store/appStore';
import { useLockStore } from '@/store/lockStore';
import * as Notifications from 'expo-notifications';

SplashScreen.preventAutoHideAsync();
configureNotificationHandler();

/** expo-router renders this when any screen throws during render. */
export function ErrorBoundary({ retry }: { error: Error; retry: () => Promise<void> }) {
  return <ErrorScreen onRetry={() => void retry()} />;
}

export default function TabLayout() {
  const colorScheme = useColorScheme();
  const palette = Colors[colorScheme === 'dark' ? 'dark' : 'light'];
  const [fontsLoaded, fontError] = useFonts({ Manrope_500Medium, Manrope_700Bold, Fraunces_600SemiBold });
  const load = useAppStore((s) => s.load);
  const isLoaded = useAppStore((s) => s.isLoaded);
  const showGuide = useAppStore((s) => shouldShowGuide(s.guide.version) || s.guideReplay);
  const lockReady = useLockStore((s) => s.ready);
  const locked = useLockStore((s) => s.locked);
  const privacyCover = useLockStore((s) => s.settings.privacyCover);
  const [covered, setCovered] = useState(false);

  const [startupFailed, setStartupFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    load().catch((e) => {
      console.error('Failed to load local data', e);
      setStartupFailed(true);
    });
    useLockStore.getState().init().catch((e) => {
      console.error('Failed to load security settings', e);
      setStartupFailed(true);
    });
    purgeStaleExports();
    void initAnalytics();
  }, [load, attempt]);

  // Start the session with amounts masked when the user asked for it (once, after both stores are ready).
  const appliedHide = useRef(false);
  useEffect(() => {
    if (!isLoaded || !lockReady || appliedHide.current) return;
    appliedHide.current = true;
    if (useLockStore.getState().settings.hideAmountsOnLaunch) useAppStore.setState({ hideAmounts: true });
  }, [isLoaded, lockReady]);

  // Check for a new APK and an over-the-air update once the app is usable; never blocks startup and fails silently offline.
  const update = useUpdateCheck();
  const apkUpdate = useApkUpdate();
  const [updateDismissed, setUpdateDismissed] = useState(false);
  const checkedUpdate = useRef(false);
  useEffect(() => {
    if (!isLoaded || !lockReady || checkedUpdate.current) return;
    checkedUpdate.current = true;
    void update.check();
    void apkUpdate.check();
  }, [isLoaded, lockReady, update, apkUpdate]);

  // Re-lock after the configured time in the background, and cover the screen in the app switcher.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      const lock = useLockStore.getState();
      if (state === 'background') lock.onBackground();
      if (state === 'active') lock.onForeground();
      setCovered(state !== 'active');
    });
    return () => sub.remove();
  }, []);

  const router = useRouter();
  const setupDone = useRef(false);

  // Once data is loaded: ask for permission on first launch, then schedule and check notifications.
  // While the first-run guide is open it asks (with an explanation); this only asks if the user skipped that step.
  useEffect(() => {
    if (!isLoaded || !lockReady || locked || showGuide || setupDone.current) return;
    setupDone.current = true;
    (async () => {
      const { notificationSettings, updateNotificationSettings } = useAppStore.getState();
      if (!notificationSettings.permissionAsked) {
        await requestPermission();
        await updateNotificationSettings({ permissionAsked: true });
      } else {
        await refreshNotifications();
      }
      await registerNotificationTask();
    })().catch((e) => console.warn('Notification setup failed', e));
  }, [isLoaded, lockReady, locked, showGuide]);

  // Tapping a notification opens the relevant screen (after unlock, if the app is locked).
  useEffect(() => {
    const sub = Notifications.addNotificationResponseReceivedListener((response) => {
      const target = response.notification.request.content.data?.target;
      if (typeof target !== 'string' || !target.startsWith('/')) return;
      const lock = useLockStore.getState();
      if (lock.locked) lock.setPendingTarget(target);
      else router.push(target as '/');
    });
    return () => sub.remove();
  }, [router]);

  const pendingTarget = useLockStore((s) => s.pendingTarget);
  useEffect(() => {
    if (locked || !pendingTarget) return;
    useLockStore.getState().setPendingTarget(null);
    router.push(pendingTarget as '/');
  }, [locked, pendingTarget, router]);

  if (startupFailed && (fontsLoaded || fontError)) {
    return (
      <ErrorScreen
        title="Couldn't open your data"
        message="eKosh couldn't read its local database. Your data has not been deleted. Try again, or restart the app."
        onRetry={() => {
          setStartupFailed(false);
          setAttempt((n) => n + 1);
        }}
      />
    );
  }

  if (!(fontsLoaded || fontError) || !isLoaded || !lockReady) return null;

  const base = colorScheme === 'dark' ? DarkTheme : DefaultTheme;
  const theme = {
    ...base,
    colors: { ...base.colors, background: palette.surface100, card: palette.surface200, text: palette.ink, primary: palette.brand, border: palette.line },
  };

  return (
    <ThemeProvider value={theme}>
      <AnimatedSplashOverlay />
      {locked ? <LockScreen /> : showGuide ? <GuideHost /> : <AppTabs />}
      <ApkUpdateSheet update={apkUpdate} hidden={locked || showGuide} />
      <BottomSheet
        visible={update.status === 'ready' && !updateDismissed && !apkUpdate.visible && !locked && !showGuide}
        title="Update ready"
        onClose={() => setUpdateDismissed(true)}>
        <KText variant="body">A new version has been downloaded. Restart to start using it. Your data stays on this device.</KText>
        <Button block onPress={() => void update.apply()}>
          Restart now
        </Button>
        <Button block variant="ghost" onPress={() => setUpdateDismissed(true)}>
          Later
        </Button>
      </BottomSheet>
      {covered && privacyCover ? (
        <View
          pointerEvents="none"
          accessible={false}
          importantForAccessibility="no-hide-descendants"
          style={[StyleSheet.absoluteFill, styles.cover, { backgroundColor: palette.surface100 }]}>
          <KText variant="displayLg">eKosh</KText>
        </View>
      ) : null}
    </ThemeProvider>
  );
}

const styles = StyleSheet.create({
  cover: { alignItems: 'center', justifyContent: 'center', zIndex: 1000 },
});
