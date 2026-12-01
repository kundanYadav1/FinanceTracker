import { StyleSheet, View } from 'react-native';

import { Button, KText } from '@/components/kosh/kosh';
import { useTheme } from '@/hooks/use-theme';

/** Full-screen, recoverable failure state. Used by the root error boundary and the startup-failure path. */
export function ErrorScreen({
  title = 'Something went wrong',
  message = 'Your data is stored safely on this device. Try again, and if the problem continues restart the app.',
  onRetry,
}: {
  title?: string;
  message?: string;
  onRetry?: () => void;
}) {
  const theme = useTheme();
  return (
    <View style={[styles.root, { backgroundColor: theme.surface100 }]} accessibilityRole="alert">
      <KText variant="title" accessibilityRole="header" style={styles.text}>
        {title}
      </KText>
      <KText variant="body" color="inkMuted" style={styles.text}>
        {message}
      </KText>
      {onRetry ? <Button onPress={onRetry}>Try again</Button> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 16 },
  text: { textAlign: 'center' },
});
