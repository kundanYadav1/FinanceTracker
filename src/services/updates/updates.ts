import * as Updates from 'expo-updates';

export type UpdateStatus = 'none' | 'ready' | 'error';

/**
 * Checks for an over-the-air (JS/asset) update and downloads it in the background.
 * Never throws: offline or any failure resolves to 'error' so core features are unaffected.
 * Disabled builds (development, Expo Go) resolve to 'none'.
 */
export async function checkAndFetchUpdate(): Promise<UpdateStatus> {
  if (!Updates.isEnabled) return 'none';
  try {
    const check = await Updates.checkForUpdateAsync();
    if (!check.isAvailable) return 'none';
    const fetched = await Updates.fetchUpdateAsync();
    return fetched.isNew ? 'ready' : 'none';
  } catch {
    return 'error';
  }
}

/** Restarts the app on the downloaded update. */
export async function applyUpdate(): Promise<void> {
  await Updates.reloadAsync();
}
