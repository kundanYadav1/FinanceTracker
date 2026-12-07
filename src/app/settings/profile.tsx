import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert } from 'react-native';

import { Button, Card, Field, KText, Screen, SectionHeading, Segmented } from '@/components/kosh/kosh';
import { Space } from '@/constants/theme';
import { DEFAULT_CURRENCY } from '@/domain/overview';
import { useAppStore } from '@/store/appStore';

const NAME_MAX_LENGTH = 60;

export default function ProfileScreen() {
  const router = useRouter();
  const profile = useAppStore((s) => s.profile);
  const setProfile = useAppStore((s) => s.setProfile);
  const calendar = useAppStore((s) => s.calendar);
  const setCalendar = useAppStore((s) => s.setCalendar);
  const [name, setName] = useState(profile?.name ?? '');
  const [busy, setBusy] = useState(false);

  const trimmed = name.trim().slice(0, NAME_MAX_LENGTH);
  const changed = trimmed !== (profile?.name ?? '');

  const save = async () => {
    setBusy(true);
    try {
      await setProfile({ name: trimmed });
      router.back();
    } catch {
      Alert.alert('Not saved', 'Your profile could not be saved. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen>
      <KText variant="title" accessibilityRole="header">
        Profile
      </KText>
      <KText variant="caption">Your name stays on this device. It is only used to greet you.</KText>

      <Card style={{ gap: Space.s4 }}>
        <Field label="Your name" value={name} onChangeText={setName} placeholder="e.g. Sita" />
        <KText variant="caption">{`Currency: ${profile?.currency ?? DEFAULT_CURRENCY} (Rs)`}</KText>
      </Card>

      <SectionHeading>Calendar</SectionHeading>
      <KText variant="caption">
        Choose how dates are entered and shown. Budgets and reports still follow English (AD) months.
      </KText>
      <Segmented
        value={calendar}
        onChange={(c) => void setCalendar(c)}
        options={[
          { value: 'BS', label: 'BS (Nepali)' },
          { value: 'AD', label: 'AD (English)' },
        ]}
      />

      <Button block onPress={() => void save()} disabled={!changed || busy}>
        Save
      </Button>
      <Button variant="ghost" onPress={() => router.back()}>
        Cancel
      </Button>
    </Screen>
  );
}
