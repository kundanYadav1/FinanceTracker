import { create } from 'zustand';

import * as SettingsDB from '@/db/appSettings';
import { shouldRelock } from '@/domain/lock/policy';
import {
  DEFAULT_SECURITY_SETTINGS,
  type BiometricResult,
  type LockMethod,
  type SecuritySettings,
} from '@/domain/security/types';
import { authenticateBiometric, isBiometricAvailable } from '@/services/lock/biometric';
import {
  changeSecret,
  getLockedUntil,
  getSecretMethod,
  removePin,
  setSecret,
  verifyPin,
  type VerifyResult,
} from '@/services/lock/pinService';

type LockState = {
  /** Settings have been read; the root layout must not render data screens before this. */
  ready: boolean;
  settings: SecuritySettings;
  locked: boolean;
  /** ms epoch until which PIN entry is refused (0 = not locked out). */
  lockedUntil: number;
  /** When the app last went to the background (null = it has not). */
  backgroundedAt: number | null;
  /** A notification target tapped while locked; opened after unlock. */
  pendingTarget: string | null;

  init: () => Promise<void>;
  updateSettings: (partial: Partial<SecuritySettings>) => Promise<void>;
  /** Turns the app lock on with a new PIN or pattern. */
  enableLock: (method: LockMethod, secret: string) => Promise<void>;
  /** Turns the app lock off; requires the current PIN or pattern. */
  disableLock: (current: string) => Promise<VerifyResult>;
  /** Replaces the PIN/pattern, possibly switching type; requires the current one. */
  changeLock: (current: string, method: LockMethod, next: string) => Promise<VerifyResult>;
  /**
   * Turns biometric unlock on or off. Turning it on needs an app lock (the PIN/pattern is the fallback),
   * biometrics set up on the device, and a successful biometric check.
   */
  setBiometric: (on: boolean) => Promise<BiometricResult>;
  /** Verifies a PIN or pattern (same rules and lockout for both). */
  unlockWithPin: (pin: string) => Promise<VerifyResult>;
  unlockWithBiometric: () => Promise<boolean>;
  lockNow: () => void;
  onBackground: () => void;
  onForeground: () => void;
  setPendingTarget: (target: string | null) => void;
  /** Called after "erase everything": security returns to defaults and the app is unlocked. */
  resetAfterErase: () => void;
};

export const useLockStore = create<LockState>((set, get) => ({
  ready: false,
  settings: DEFAULT_SECURITY_SETTINGS,
  locked: false,
  lockedUntil: 0,
  backgroundedAt: null,
  pendingTarget: null,

  init: async () => {
    let settings = await SettingsDB.getSecuritySettings();
    const storedMethod = await getSecretMethod();
    // Lock enabled but the secret is gone (e.g. secure storage was cleared): never trap the user outside their data.
    if (settings.lockEnabled && !storedMethod) {
      settings = { ...settings, lockEnabled: false, biometricEnabled: false };
      await SettingsDB.saveSecuritySettings(settings);
    } else if (storedMethod && storedMethod !== settings.lockMethod) {
      // The secret is the source of truth for its own type; show the matching pad.
      settings = { ...settings, lockMethod: storedMethod };
      await SettingsDB.saveSecuritySettings(settings);
    }
    set({
      settings,
      locked: settings.lockEnabled,
      lockedUntil: settings.lockEnabled ? await getLockedUntil() : 0,
      ready: true,
    });
  },

  updateSettings: async (partial) => {
    const next = { ...get().settings, ...partial };
    if (!next.lockEnabled) next.biometricEnabled = false;
    await SettingsDB.saveSecuritySettings(next);
    set({ settings: next });
  },

  enableLock: async (method, secret) => {
    await setSecret(method, secret);
    await get().updateSettings({ lockEnabled: true, lockMethod: method });
  },

  disableLock: async (current) => {
    const result = await removePin(current);
    if (result.ok) await get().updateSettings({ lockEnabled: false, biometricEnabled: false });
    else if ('lockedUntil' in result) set({ lockedUntil: result.lockedUntil });
    return result;
  },

  changeLock: async (current, method, next) => {
    const result = await changeSecret(current, method, next);
    if (result.ok) await get().updateSettings({ lockMethod: method });
    return result;
  },

  setBiometric: async (on) => {
    if (!on) {
      await get().updateSettings({ biometricEnabled: false });
      return 'off';
    }
    if (!get().settings.lockEnabled) return 'needs-lock';
    if (!(await isBiometricAvailable())) return 'unavailable';
    if (!(await authenticateBiometric('Confirm to turn on biometric unlock'))) return 'cancelled';
    await get().updateSettings({ biometricEnabled: true });
    return 'ok';
  },

  unlockWithPin: async (pin) => {
    const result = await verifyPin(pin);
    if (result.ok) set({ locked: false, lockedUntil: 0, backgroundedAt: null });
    else if ('lockedUntil' in result) set({ lockedUntil: result.lockedUntil });
    return result;
  },

  unlockWithBiometric: async () => {
    const { settings } = get();
    if (!settings.biometricEnabled || !(await isBiometricAvailable())) return false;
    const ok = await authenticateBiometric();
    if (ok) set({ locked: false, backgroundedAt: null });
    return ok;
  },

  lockNow: () => set({ locked: get().settings.lockEnabled }),

  onBackground: () => set({ backgroundedAt: Date.now() }),

  onForeground: () => {
    const { settings, backgroundedAt, locked } = get();
    if (!settings.lockEnabled || locked) return;
    if (shouldRelock(backgroundedAt, Date.now(), settings.lockTimeoutSec)) set({ locked: true });
    set({ backgroundedAt: null });
  },

  setPendingTarget: (pendingTarget) => set({ pendingTarget }),

  resetAfterErase: () =>
    set({ settings: DEFAULT_SECURITY_SETTINGS, locked: false, lockedUntil: 0, backgroundedAt: null, pendingTarget: null }),
}));
