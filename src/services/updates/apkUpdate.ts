import * as Application from 'expo-application';
import { File, Paths } from 'expo-file-system';
import * as IntentLauncher from 'expo-intent-launcher';
import * as Updates from 'expo-updates';
import { Platform } from 'react-native';

import { LATEST_RELEASE_URL, newerApkRelease, type ApkRelease } from '@/domain/updates/release';

export type ApkCheck = { status: 'available'; release: ApkRelease } | { status: 'none' | 'error' };

const FLAG_GRANT_READ_URI_PERMISSION = 1;

/**
 * Looks for a newer APK. Never throws: offline or any failure resolves to 'error'.
 * Only installed Android builds check; development builds and other platforms resolve to 'none'.
 */
export async function checkForApkUpdate(): Promise<ApkCheck> {
  const installed = Application.nativeApplicationVersion;
  if (Platform.OS !== 'android' || !Updates.isEnabled || !installed) return { status: 'none' };
  try {
    const response = await fetch(LATEST_RELEASE_URL, { headers: { Accept: 'application/vnd.github+json' } });
    // 404 means nothing has been released yet.
    if (response.status === 404) return { status: 'none' };
    if (!response.ok) return { status: 'error' };
    const release = newerApkRelease(await response.json(), installed);
    return release ? { status: 'available', release } : { status: 'none' };
  } catch {
    return { status: 'error' };
  }
}

/**
 * Downloads the APK and opens the Android installer, where the user confirms the install.
 * Throws if the download or the installer fails.
 */
export async function downloadAndInstall(release: ApkRelease, onProgress: (percent: number) => void): Promise<void> {
  const file = await File.downloadFileAsync(release.url, new File(Paths.cache, 'ekosh-update.apk'), {
    idempotent: true,
    onProgress: ({ bytesWritten, totalBytes }) => {
      if (totalBytes > 0) onProgress((bytesWritten / totalBytes) * 100);
    },
  });
  await IntentLauncher.startActivityAsync('android.intent.action.VIEW', {
    data: file.contentUri,
    type: 'application/vnd.android.package-archive',
    flags: FLAG_GRANT_READ_URI_PERMISSION,
  });
}
