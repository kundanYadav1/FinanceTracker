import * as Application from 'expo-application';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Animated, Modal, Pressable, ScrollView, StyleSheet, Switch, useWindowDimensions, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Icon, type IconName } from '@/components/kosh/icons';
import { KText, Segmented } from '@/components/kosh/kosh';
import { Radius, Space, TapMin } from '@/constants/theme';
import { biometricMessage, lockMethodLabel } from '@/domain/security/types';
import { useTheme } from '@/hooks/use-theme';
import { isBiometricAvailable } from '@/services/lock/biometric';
import { useAppStore } from '@/store/appStore';
import { useLockStore } from '@/store/lockStore';

const PANEL_MAX = 340;

/** Slide-in menu from the left: profile, app lock, calendar and links to every settings page. */
export function SideMenu({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const theme = useTheme();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const reduceMotion = useReducedMotion();
  const panelWidth = Math.min(PANEL_MAX, width * 0.86);

  const profile = useAppStore((s) => s.profile);
  const calendar = useAppStore((s) => s.calendar);
  const setCalendar = useAppStore((s) => s.setCalendar);
  const guideLanguage = useAppStore((s) => s.guide.language);
  const setGuideLanguage = useAppStore((s) => s.setGuideLanguage);
  const replayGuide = useAppStore((s) => s.replayGuide);
  const lockEnabled = useLockStore((s) => s.settings.lockEnabled);
  const lockMethod = useLockStore((s) => s.settings.lockMethod);
  const biometricEnabled = useLockStore((s) => s.settings.biometricEnabled);
  const setBiometric = useLockStore((s) => s.setBiometric);

  // Stays mounted while the close animation runs.
  const [mounted, setMounted] = useState(visible);
  if (visible && !mounted) setMounted(true);
  const [bioAvailable, setBioAvailable] = useState<boolean | null>(null);
  const [progress] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (visible) void isBiometricAvailable().then(setBioAvailable);
    Animated.timing(progress, {
      toValue: visible ? 1 : 0,
      duration: reduceMotion ? 0 : visible ? 220 : 180,
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (finished && !visible) setMounted(false);
    });
  }, [visible, progress, reduceMotion]);

  const go = (path: string) => {
    onClose();
    router.push(path as '/');
  };

  const onBiometric = async (on: boolean) => {
    if (on && !lockEnabled) {
      // Biometrics need a PIN or pattern behind them; set that up first, then biometrics are turned on.
      go('/settings/security?intent=biometric');
      return;
    }
    const message = biometricMessage(await setBiometric(on));
    if (message) Alert.alert('Biometric unlock', message);
  };

  const name = profile?.name.trim() ?? '';
  const initial = name ? name.charAt(0).toUpperCase() : null;

  const bioCaption =
    bioAvailable === false
      ? 'Not available on this device. Use a PIN or pattern.'
      : biometricEnabled
        ? 'Fingerprint or face unlocks eKosh'
        : 'Unlock with fingerprint or face';

  return (
    <Modal visible={mounted} transparent animationType="none" statusBarTranslucent navigationBarTranslucent onRequestClose={onClose}>
      <View style={StyleSheet.absoluteFill}>
        <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: theme.scrim, opacity: progress }]}>
          <Pressable accessibilityLabel="Close menu" style={StyleSheet.absoluteFill} onPress={onClose} />
        </Animated.View>

        <Animated.View
          accessibilityViewIsModal
          style={[
            styles.panel,
            {
              width: panelWidth,
              backgroundColor: theme.surface100,
              transform: [{ translateX: progress.interpolate({ inputRange: [0, 1], outputRange: [-panelWidth, 0] }) }],
            },
          ]}>
          <SafeAreaView edges={['top', 'bottom', 'left']} style={{ flex: 1 }}>
            <ScrollView contentContainerStyle={{ padding: Space.s4, gap: Space.s5 }}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={name ? `Profile, ${name}. Edit` : 'Add your name'}
                onPress={() => go('/settings/profile')}
                style={[styles.profile, { backgroundColor: theme.surface200, borderColor: theme.line }]}>
                <View style={[styles.avatar, { backgroundColor: theme.brand }]}>
                  {initial ? (
                    <KText variant="title" style={{ color: theme.onBrand }}>
                      {initial}
                    </KText>
                  ) : (
                    <Icon name="user" color={theme.onBrand} />
                  )}
                </View>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <KText variant="bodyStrong" numberOfLines={1}>
                    {name || 'Add your name'}
                  </KText>
                  <KText variant="caption">Edit profile</KText>
                </View>
                <Icon name="chevron-right" color={theme.inkMuted} size={20} />
              </Pressable>

              <View style={{ gap: Space.s1 }}>
                <KText variant="overline">Security</KText>
                <View style={styles.row}>
                  <RowIcon name="fingerprint" />
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <KText variant="bodyStrong">Biometric lock</KText>
                    <KText variant="caption">{bioCaption}</KText>
                  </View>
                  <Switch
                    accessibilityLabel="Biometric lock"
                    disabled={bioAvailable !== true}
                    value={biometricEnabled}
                    onValueChange={(on) => void onBiometric(on)}
                    trackColor={{ true: theme.brand, false: theme.lineStrong }}
                  />
                </View>
                <MenuRow
                  icon="lock"
                  title="App lock"
                  hint={lockEnabled ? `On · ${lockMethodLabel(lockMethod)}` : 'Off · set a PIN or pattern'}
                  onPress={() => go('/settings/security')}
                />
              </View>

              <View style={{ gap: Space.s2 }}>
                <KText variant="overline">Calendar</KText>
                <Segmented
                  value={calendar}
                  onChange={(c) => void setCalendar(c)}
                  options={[
                    { value: 'BS', label: 'BS (Nepali)' },
                    { value: 'AD', label: 'AD (English)' },
                  ]}
                />
              </View>

              <View style={{ gap: Space.s1 }}>
                <KText variant="overline">More</KText>
                <MenuRow icon="bell" title="Notifications" hint="Reminders and alerts" onPress={() => go('/settings/notifications')} />
                <MenuRow icon="shield" title="Privacy" hint="Hide amounts and app preview" onPress={() => go('/settings/privacy')} />
                <MenuRow icon="database" title="Data & backup" hint="Export, back up or restore" onPress={() => go('/settings/data')} />
                <MenuRow icon="settings" title="All settings" hint="Updates and more" onPress={() => go('/settings')} />
              </View>

              <View style={{ gap: Space.s2 }}>
                <KText variant="overline">Help</KText>
                <MenuRow
                  icon="refresh"
                  title="How to use eKosh"
                  hint="Replay the welcome guide and Home tour"
                  onPress={() => {
                    onClose();
                    replayGuide();
                  }}
                />
                <KText variant="caption">Guide language</KText>
                <Segmented
                  value={guideLanguage}
                  onChange={(l) => void setGuideLanguage(l)}
                  options={[
                    { value: 'en', label: 'English' },
                    { value: 'ne', label: 'नेपाली' },
                  ]}
                />
              </View>

              <KText variant="caption" style={{ textAlign: 'center' }}>
                {`eKosh ${Application.nativeApplicationVersion ?? ''}`.trim()}
              </KText>
            </ScrollView>
          </SafeAreaView>
        </Animated.View>
      </View>
    </Modal>
  );
}

function RowIcon({ name }: { name: IconName }) {
  const theme = useTheme();
  return (
    <View style={[styles.rowIcon, { backgroundColor: theme.brandTint }]}>
      <Icon name={name} color={theme.brand} size={20} />
    </View>
  );
}

function MenuRow({ icon, title, hint, onPress }: { icon: IconName; title: string; hint: string; onPress: () => void }) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${hint}`}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: theme.surface300 }]}>
      <RowIcon name={icon} />
      <View style={{ flex: 1, minWidth: 0 }}>
        <KText variant="bodyStrong">{title}</KText>
        <KText variant="caption" numberOfLines={1}>
          {hint}
        </KText>
      </View>
      <Icon name="chevron-right" color={theme.inkMuted} size={20} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  panel: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    borderTopRightRadius: Radius.lg,
    borderBottomRightRadius: Radius.lg,
    overflow: 'hidden',
  },
  profile: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.s3,
    padding: Space.s3,
    borderWidth: 1,
    borderRadius: Radius.md,
  },
  avatar: { width: 48, height: 48, borderRadius: Radius.full, alignItems: 'center', justifyContent: 'center' },
  row: {
    minHeight: TapMin + 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.s3,
    paddingHorizontal: Space.s2,
    borderRadius: Radius.sm,
  },
  rowIcon: { width: 36, height: 36, borderRadius: Radius.sm, alignItems: 'center', justifyContent: 'center' },
});
