import { File } from 'expo-file-system';
import * as IntentLauncher from 'expo-intent-launcher';
import * as Updates from 'expo-updates';
import { Platform } from 'react-native';

import { checkForApkUpdate, downloadAndInstall } from '@/services/updates/apkUpdate';

jest.mock('expo-updates', () => ({ isEnabled: true }));
jest.mock('expo-application', () => ({ nativeApplicationVersion: '1.1.0' }));
jest.mock('expo-intent-launcher', () => ({ startActivityAsync: jest.fn() }));
jest.mock('expo-file-system', () => ({
  Paths: { cache: 'cache' },
  File: Object.assign(jest.fn(), { downloadFileAsync: jest.fn() }),
}));

const url = 'https://github.com/kundanYadav1/FinanceTracker/releases/download/v1.2.0/ekosh.apk';
const latest = { tag_name: 'v1.2.0', assets: [{ browser_download_url: url }] };
const fetchMock = jest.fn();
const reply = (status: number, body: unknown = {}) => ({ status, ok: status < 400, json: async () => body });

beforeEach(() => {
  jest.clearAllMocks();
  global.fetch = fetchMock;
  jest.replaceProperty(Platform, 'OS', 'android');
  (Updates as { isEnabled: boolean }).isEnabled = true;
});

describe('checkForApkUpdate', () => {
  it('reports a newer release', async () => {
    fetchMock.mockResolvedValue(reply(200, latest));
    expect(await checkForApkUpdate()).toEqual({ status: 'available', release: { version: '1.2.0', url } });
  });

  it('does not use the network in development builds', async () => {
    (Updates as { isEnabled: boolean }).isEnabled = false;
    expect(await checkForApkUpdate()).toEqual({ status: 'none' });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('treats a repository without releases as up to date', async () => {
    fetchMock.mockResolvedValue(reply(404));
    expect(await checkForApkUpdate()).toEqual({ status: 'none' });
  });

  it('resolves to error when offline or refused', async () => {
    fetchMock.mockRejectedValueOnce(new Error('offline'));
    expect(await checkForApkUpdate()).toEqual({ status: 'error' });
    fetchMock.mockResolvedValueOnce(reply(403));
    expect(await checkForApkUpdate()).toEqual({ status: 'error' });
  });
});

describe('downloadAndInstall', () => {
  it('reports progress and opens the installer for the downloaded file', async () => {
    (File.downloadFileAsync as jest.Mock).mockImplementation(async (_url, _to, options) => {
      options.onProgress({ bytesWritten: 5, totalBytes: 10 });
      return { contentUri: 'content://ekosh-update.apk' };
    });
    const onProgress = jest.fn();

    await downloadAndInstall({ version: '1.2.0', url }, onProgress);

    expect(onProgress).toHaveBeenCalledWith(50);
    expect(IntentLauncher.startActivityAsync).toHaveBeenCalledWith('android.intent.action.VIEW', {
      data: 'content://ekosh-update.apk',
      type: 'application/vnd.android.package-archive',
      flags: 1,
    });
  });
});
