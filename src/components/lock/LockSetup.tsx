import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { BottomSheet, Card, KText } from '@/components/kosh/kosh';
import { Space } from '@/constants/theme';
import { isWeakPin } from '@/domain/lock/policy';
import type { LockMethod } from '@/domain/security/types';
import { useTheme } from '@/hooks/use-theme';

import { PinEntryModal } from './PinEntryModal';

type Props = {
  visible: boolean;
  /** Title of the lock-type chooser. */
  title?: string;
  /** Marks the method in use when changing an existing lock. */
  currentMethod?: LockMethod;
  /**
   * Saves the new secret (already entered twice and checked for weak PINs).
   * Returns an error to show, or null when accepted; the flow then closes.
   */
  onSubmit: (method: LockMethod, secret: string) => Promise<string | null>;
  onClose: () => void;
};

/**
 * Shared "choose PIN or pattern → enter it twice" flow, used by Security and the first-run guide.
 * The caller decides what saving means (turn the lock on, or replace the current secret).
 */
export function LockSetup({ visible, title = 'Choose a lock type', currentMethod, onSubmit, onClose }: Props) {
  const [method, setMethod] = useState<LockMethod | null>(null);

  const close = () => {
    setMethod(null);
    onClose();
  };

  return (
    <>
      <LockTypeSheet
        visible={visible && method === null}
        title={title}
        current={currentMethod}
        onClose={close}
        onPick={setMethod}
      />
      <PinEntryModal
        visible={visible && method !== null}
        method={method ?? 'pin'}
        title={method === 'pattern' ? 'Draw a pattern' : 'Create a PIN'}
        hint={
          method === 'pattern'
            ? 'Join at least 4 dots. If you forget it, the only way back in is erasing the app’s data, so back up first.'
            : 'Use 4 to 6 digits. If you forget it, the only way back in is erasing the app’s data, so back up first.'
        }
        confirm
        onCancel={close}
        onSubmit={async (secret) => {
          if (!method) return null;
          if (method === 'pin' && isWeakPin(secret)) return 'Too easy to guess. Avoid repeats and runs like 1234.';
          const error = await onSubmit(method, secret);
          if (!error) setMethod(null);
          return error;
        }}
      />
    </>
  );
}

export function LockTypeSheet({
  visible,
  title,
  current,
  onClose,
  onPick,
}: {
  visible: boolean;
  title: string;
  current?: LockMethod;
  onClose: () => void;
  onPick: (method: LockMethod) => void;
}) {
  const theme = useTheme();
  const options: { method: LockMethod; title: string; hint: string }[] = [
    { method: 'pin', title: 'PIN', hint: '4 to 6 digits. Works with screen readers.' },
    { method: 'pattern', title: 'Pattern', hint: 'Join at least 4 dots on a 3 × 3 grid.' },
  ];
  return (
    <BottomSheet visible={visible} title={title} onClose={onClose}>
      <View style={{ gap: Space.s3 }}>
        {options.map((o) => (
          <Pressable
            key={o.method}
            accessibilityRole="button"
            accessibilityLabel={`${o.title}. ${o.hint}`}
            onPress={() => onPick(o.method)}>
            <Card style={{ gap: 2, borderColor: current === o.method ? theme.brand : undefined }}>
              <KText variant="bodyStrong">{current === o.method ? `${o.title} (current)` : o.title}</KText>
              <KText variant="caption">{o.hint}</KText>
            </Card>
          </Pressable>
        ))}
      </View>
    </BottomSheet>
  );
}
