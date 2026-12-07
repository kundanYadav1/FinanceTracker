import * as Application from 'expo-application';
import { useRouter } from 'expo-router';
import { Pressable, View } from 'react-native';

import { ApkUpdateSheet } from '@/components/apk-update-sheet';
import { Button, Card, KText, Screen } from '@/components/kosh/kosh';
import { Space } from '@/constants/theme';
import { useApkUpdate } from '@/hooks/use-apk-update';
import { useUpdateCheck } from '@/hooks/use-update-check';
import { useLockStore } from '@/store/lockStore';

const ITEMS: { path: string; title: string; hint: string }[] = [
  { path: '/settings/profile', title: 'Profile', hint: 'Your name and calendar (BS or AD)' },
  { path: '/settings/notifications', title: 'Notifications', hint: 'Reminders and alerts' },
  { path: '/settings/security', title: 'Security', hint: 'PIN, pattern and biometric lock' },
  { path: '/settings/privacy', title: 'Privacy', hint: 'Screen privacy and how your data is stored' },
  { path: '/settings/data', title: 'Data & backup', hint: 'Export, back up, restore or delete your data' },
];

export default function SettingsHome() {
  const router = useRouter();
  const lockEnabled = useLockStore((s) => s.settings.lockEnabled);
  const lockMethod = useLockStore((s) => s.settings.lockMethod);
  const update = useUpdateCheck();
  const apkUpdate = useApkUpdate();
  const updateHint = apkUpdate.release
    ? `Version ${apkUpdate.release.version} is available. Tap to install.`
    : update.status === 'checking' || apkUpdate.status === 'checking'
      ? 'Checking…'
      : update.status === 'ready'
        ? 'Update ready. Tap to restart.'
        : update.status === 'error' || apkUpdate.status === 'error'
          ? 'Could not check. Try again when online.'
          : update.status === 'none'
            ? 'You have the latest version'
            : `Version ${Application.nativeApplicationVersion ?? ''}`.trim();
  const onUpdatePress = () => {
    if (!apkUpdate.release && update.status === 'ready') return void update.apply();
    void apkUpdate.check();
    void update.check();
  };

  return (
    <Screen>
      <KText variant="title" accessibilityRole="header">
        Settings
      </KText>
      <View style={{ gap: Space.s3 }}>
        {ITEMS.map((item) => (
          <Pressable
            key={item.path}
            accessibilityRole="button"
            accessibilityLabel={`${item.title}. ${item.hint}`}
            onPress={() => router.push(item.path as '/')}>
            <Card style={{ gap: 2 }}>
              <KText variant="bodyStrong">{item.title}</KText>
              <KText variant="caption">
                {item.path.endsWith('security') ? (lockEnabled ? `App lock is on · ${lockMethod === 'pattern' ? 'Pattern' : 'PIN'}` : 'App lock is off') : item.hint}
              </KText>
            </Card>
          </Pressable>
        ))}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Check for updates. ${updateHint}`}
          onPress={onUpdatePress}>
          <Card style={{ gap: 2 }}>
            <KText variant="bodyStrong">Check for updates</KText>
            <KText variant="caption">{updateHint}</KText>
          </Card>
        </Pressable>
      </View>
      <Button variant="ghost" onPress={() => router.back()}>
        Done
      </Button>
      <ApkUpdateSheet update={apkUpdate} />
    </Screen>
  );
}
