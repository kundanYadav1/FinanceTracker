export type LockTimeoutSec = 0 | 60 | 300;

export const LOCK_TIMEOUT_OPTIONS: { value: LockTimeoutSec; label: string }[] = [
  { value: 0, label: 'Immediately' },
  { value: 60, label: 'After 1 minute' },
  { value: 300, label: 'After 5 minutes' },
];

/** How the app lock is opened (ADR-0017). Biometrics are an optional shortcut on top of either. */
export type LockMethod = 'pin' | 'pattern';

export function isLockMethod(value: unknown): value is LockMethod {
  return value === 'pin' || value === 'pattern';
}

export function lockMethodLabel(method: LockMethod): string {
  return method === 'pattern' ? 'Pattern' : 'PIN';
}

/** Outcome of turning biometric unlock on or off. */
export type BiometricResult = 'ok' | 'off' | 'needs-lock' | 'unavailable' | 'cancelled';

/** What to tell the user when biometric unlock could not be turned on (null = nothing to say). */
export function biometricMessage(result: BiometricResult): string | null {
  switch (result) {
    case 'needs-lock':
      return 'Set up a PIN or pattern first. It is your way in if biometrics fail.';
    case 'unavailable':
      return 'This device has no fingerprint or face unlock set up. Use a PIN or pattern instead.';
    default:
      return null;
  }
}

export type SecuritySettings = {
  lockEnabled: boolean;
  lockMethod: LockMethod;
  biometricEnabled: boolean;
  lockTimeoutSec: LockTimeoutSec;
  /** Cover the app in the task switcher / when inactive. */
  privacyCover: boolean;
  /** Start each session with amounts masked. */
  hideAmountsOnLaunch: boolean;
};

export const DEFAULT_SECURITY_SETTINGS: SecuritySettings = {
  lockEnabled: false,
  lockMethod: 'pin',
  biometricEnabled: false,
  lockTimeoutSec: 0,
  privacyCover: true,
  hideAmountsOnLaunch: false,
};
