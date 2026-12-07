import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Alert, StyleSheet, Switch, View } from 'react-native';

import { Button, Card, KText, Screen, SectionHeading, Segmented } from '@/components/kosh/kosh';
import { LockSetup } from '@/components/lock/LockSetup';
import { PinEntryModal } from '@/components/lock/PinEntryModal';
import { Space } from '@/constants/theme';
import { remainingLockoutSec } from '@/domain/lock/policy';
import { biometricMessage, LOCK_TIMEOUT_OPTIONS, lockMethodLabel, type LockMethod } from '@/domain/security/types';
import { useTheme } from '@/hooks/use-theme';
import { isBiometricAvailable } from '@/services/lock/biometric';
import { verifyPin, type VerifyResult } from '@/services/lock/pinService';
import { useLockStore } from '@/store/lockStore';

/** enable: turn the lock on · change: replace PIN/pattern (or switch type) · disable: turn it off. */
type Purpose = 'enable' | 'change' | 'disable';
type Flow =
  | null
  | { step: 'setup'; purpose: 'enable' | 'change' }
  | { step: 'verify'; purpose: Exclude<Purpose, 'enable'> };

function failureMessage(result: VerifyResult, noun: string): string | null {
  if (result.ok) return null;
  if (result.reason === 'locked') return `Too many attempts. Try again in ${remainingLockoutSec(result.lockedUntil, Date.now())}s.`;
  if (result.reason === 'wrong') return `Wrong ${noun}.`;
  return `No ${noun} is set.`;
}

export default function SecurityScreen() {
  const router = useRouter();
  const theme = useTheme();
  const { intent } = useLocalSearchParams<{ intent?: string }>();
  const settings = useLockStore((s) => s.settings);
  const update = useLockStore((s) => s.updateSettings);
  const enableLock = useLockStore((s) => s.enableLock);
  const disableLock = useLockStore((s) => s.disableLock);
  const changeLock = useLockStore((s) => s.changeLock);
  const setBiometric = useLockStore((s) => s.setBiometric);
  // Arriving from the side menu's biometric switch with no lock yet: start the lock setup straight away.
  const [flow, setFlow] = useState<Flow>(() =>
    intent === 'biometric' && !settings.lockEnabled ? { step: 'setup', purpose: 'enable' } : null,
  );
  const [bioAvailable, setBioAvailable] = useState(false);
  const currentSecret = useRef('');
  /** Turn biometrics on once the lock has been set up (when arriving from the side menu's biometric switch). */
  const wantsBiometric = useRef(intent === 'biometric');

  const currentNoun = settings.lockMethod === 'pattern' ? 'pattern' : 'PIN';

  useEffect(() => {
    isBiometricAvailable().then(setBioAvailable);
  }, []);

  const save = (partial: Parameters<typeof update>[0]) =>
    update(partial).catch(() => Alert.alert('Not saved', 'Your setting could not be saved. Please try again.'));

  const toggleBiometric = async (on: boolean) => {
    const message = biometricMessage(await setBiometric(on));
    if (message) Alert.alert('Biometric unlock', message);
  };

  const close = () => {
    currentSecret.current = '';
    setFlow(null);
  };

  const onNewSecret = async (purpose: 'enable' | 'change', method: LockMethod, secret: string) => {
    if (purpose === 'enable') {
      await enableLock(method, secret);
      close();
      if (wantsBiometric.current) {
        wantsBiometric.current = false;
        if (await isBiometricAvailable()) await toggleBiometric(true);
      }
      return null;
    }
    const result = await changeLock(currentSecret.current, method, secret);
    if (!result.ok) return failureMessage(result, currentNoun);
    close();
    Alert.alert(`${lockMethodLabel(method)} saved`, `Use your new ${method === 'pattern' ? 'pattern' : 'PIN'} next time you unlock.`);
    return null;
  };

  return (
    <Screen>
      <KText variant="title" accessibilityRole="header">
        Security
      </KText>
      <KText variant="caption">
        The app lock keeps other people out of eKosh. It does not encrypt your data on the device.
      </KText>

      <Card style={{ gap: Space.s4 }}>
        <View style={styles.row}>
          <View style={{ flex: 1, gap: 2 }}>
            <KText variant="bodyStrong">App lock</KText>
            <KText variant="caption">
              {settings.lockEnabled
                ? `On · unlock with your ${currentNoun}.`
                : 'Ask for a PIN or pattern when eKosh opens.'}
            </KText>
          </View>
          <Switch
            accessibilityLabel="App lock"
            value={settings.lockEnabled}
            onValueChange={(on) => setFlow(on ? { step: 'setup', purpose: 'enable' } : { step: 'verify', purpose: 'disable' })}
            trackColor={{ true: theme.brand, false: theme.lineStrong }}
          />
        </View>

        <View style={styles.row}>
          <View style={{ flex: 1, gap: 2 }}>
            <KText variant="bodyStrong">Biometric unlock</KText>
            <KText variant="caption">
              {!bioAvailable
                ? 'Not available on this device. Use a PIN or pattern instead.'
                : settings.lockEnabled
                  ? `Use fingerprint or face. Your ${currentNoun} always works too.`
                  : 'Turn on the app lock first. Your PIN or pattern is the backup.'}
            </KText>
          </View>
          <Switch
            accessibilityLabel="Biometric unlock"
            disabled={!bioAvailable}
            value={settings.biometricEnabled}
            onValueChange={(on) => {
              if (on && !settings.lockEnabled) {
                wantsBiometric.current = true;
                setFlow({ step: 'setup', purpose: 'enable' });
              } else void toggleBiometric(on);
            }}
            trackColor={{ true: theme.brand, false: theme.lineStrong }}
          />
        </View>

        {settings.lockEnabled ? (
          <Button variant="secondary" onPress={() => setFlow({ step: 'verify', purpose: 'change' })}>
            Change PIN or pattern
          </Button>
        ) : null}
      </Card>

      {settings.lockEnabled ? (
        <>
          <SectionHeading>Lock when I leave the app</SectionHeading>
          <Segmented
            options={LOCK_TIMEOUT_OPTIONS.map((o) => ({ value: String(o.value), label: o.label.replace('After ', '') }))}
            value={String(settings.lockTimeoutSec)}
            onChange={(v) => void save({ lockTimeoutSec: Number(v) as 0 | 60 | 300 })}
          />
          <KText variant="caption">
            {`There is no way to recover a forgotten ${currentNoun}. Keep a backup in Data & backup.`}
          </KText>
        </>
      ) : null}

      <Button variant="ghost" onPress={() => router.back()}>
        Done
      </Button>

      <LockSetup
        visible={flow?.step === 'setup'}
        title={flow?.step === 'setup' && flow.purpose === 'change' ? 'New lock type' : 'Choose a lock type'}
        currentMethod={flow?.step === 'setup' && flow.purpose === 'change' ? settings.lockMethod : undefined}
        onClose={close}
        onSubmit={(method, secret) => onNewSecret(flow?.step === 'setup' ? flow.purpose : 'enable', method, secret)}
      />

      <PinEntryModal
        visible={flow?.step === 'verify'}
        method={settings.lockMethod}
        title={settings.lockMethod === 'pattern' ? 'Draw your current pattern' : 'Enter your current PIN'}
        hint={flow?.step === 'verify' && flow.purpose === 'disable' ? 'Confirm it’s you to turn app lock off.' : 'Confirm it’s you first.'}
        onCancel={close}
        onSubmit={async (secret) => {
          if (flow?.step !== 'verify') return null;
          if (flow.purpose === 'disable') {
            const result = await disableLock(secret);
            if (!result.ok) return failureMessage(result, currentNoun);
            close();
            return null;
          }
          const result = await verifyPin(secret);
          if (!result.ok) return failureMessage(result, currentNoun);
          currentSecret.current = secret;
          setFlow({ step: 'setup', purpose: 'change' });
          return null;
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Space.s3 },
});
