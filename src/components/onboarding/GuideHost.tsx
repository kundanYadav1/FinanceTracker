import * as Notifications from 'expo-notifications';
import { useEffect, useState } from 'react';
import { Alert } from 'react-native';

import { LockSetup } from '@/components/lock/LockSetup';
import { OVERALL_SCOPE_KEY, resolveBudgetForMonth } from '@/domain/budget';
import { DEFAULT_CURRENCY, monthKey } from '@/domain/overview';
import { biometricMessage } from '@/domain/security/types';
import { isBiometricAvailable } from '@/services/lock/biometric';
import { requestPermission } from '@/services/notifications/scheduler';
import { useAppStore } from '@/store/appStore';
import { useLockStore } from '@/store/lockStore';

import { WelcomeGuide, type NotificationStatus } from './WelcomeGuide';

/** Connects the first-run guide to the stores and services. Rendered by the root layout while the guide is due. */
export function GuideHost() {
  const guide = useAppStore((s) => s.guide);
  const profile = useAppStore((s) => s.profile);
  const calendar = useAppStore((s) => s.calendar);
  const budgetVersions = useAppStore((s) => s.budgetVersions);
  const { setGuideLanguage, setProfile, setCalendar, setBudget, finishGuide, updateNotificationSettings } =
    useAppStore.getState();
  const lockEnabled = useLockStore((s) => s.settings.lockEnabled);
  const enableLock = useLockStore((s) => s.enableLock);
  const setBiometric = useLockStore((s) => s.setBiometric);

  const [lockSetupOpen, setLockSetupOpen] = useState(false);
  const [notificationStatus, setNotificationStatus] = useState<NotificationStatus | null>(null);

  useEffect(() => {
    Notifications.getPermissionsAsync()
      .then((p) => setNotificationStatus(p.granted ? 'allowed' : 'unknown'))
      .catch(() => setNotificationStatus('unknown'));
  }, []);

  const currentBudget = resolveBudgetForMonth(budgetVersions, OVERALL_SCOPE_KEY, monthKey(new Date()));
  const currency = profile?.currency ?? DEFAULT_CURRENCY;

  // Wait for the permission check so the notification card starts in the right state.
  if (notificationStatus === null) return null;

  return (
    <>
      <WelcomeGuide
        language={guide.language}
        onLanguageChange={(l) => void setGuideLanguage(l)}
        name={profile?.name ?? ''}
        onNameSave={(name) => setProfile({ name })}
        calendar={calendar}
        onCalendarChange={(c) => void setCalendar(c)}
        budgetCents={currentBudget?.amountCents ?? null}
        currency={currency}
        onBudgetSave={(cents) => setBudget('overall', null, cents)}
        notificationStatus={notificationStatus}
        onRequestNotifications={async () => {
          const granted = await requestPermission();
          await updateNotificationSettings({ permissionAsked: true });
          return granted;
        }}
        lockEnabled={lockEnabled}
        onSetUpLock={() => setLockSetupOpen(true)}
        onFinish={({ tour }) => void finishGuide({ tour })}
      />
      <LockSetup
        visible={lockSetupOpen}
        onClose={() => setLockSetupOpen(false)}
        onSubmit={async (method, secret) => {
          await enableLock(method, secret);
          setLockSetupOpen(false);
          // Offer fingerprint/face straight away when the phone supports it; the PIN/pattern stays the backup.
          if (await isBiometricAvailable()) {
            const message = biometricMessage(await setBiometric(true));
            if (message) Alert.alert('Biometric unlock', message);
          }
          return null;
        }}
      />
    </>
  );
}
