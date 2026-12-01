import * as Updates from 'expo-updates';

import { checkAndFetchUpdate } from '@/services/updates/updates';

jest.mock('expo-updates', () => ({
  isEnabled: true,
  checkForUpdateAsync: jest.fn(),
  fetchUpdateAsync: jest.fn(),
  reloadAsync: jest.fn(),
}));

const mocked = Updates as unknown as {
  isEnabled: boolean;
  checkForUpdateAsync: jest.Mock;
  fetchUpdateAsync: jest.Mock;
};

beforeEach(() => {
  jest.clearAllMocks();
  mocked.isEnabled = true;
});

describe('checkAndFetchUpdate', () => {
  it('does nothing when updates are disabled', async () => {
    mocked.isEnabled = false;
    expect(await checkAndFetchUpdate()).toBe('none');
    expect(mocked.checkForUpdateAsync).not.toHaveBeenCalled();
  });

  it('returns none when no update is available', async () => {
    mocked.checkForUpdateAsync.mockResolvedValue({ isAvailable: false });
    expect(await checkAndFetchUpdate()).toBe('none');
    expect(mocked.fetchUpdateAsync).not.toHaveBeenCalled();
  });

  it('fetches and returns ready when an update is available', async () => {
    mocked.checkForUpdateAsync.mockResolvedValue({ isAvailable: true });
    mocked.fetchUpdateAsync.mockResolvedValue({ isNew: true });
    expect(await checkAndFetchUpdate()).toBe('ready');
  });

  it('returns error instead of throwing when offline', async () => {
    mocked.checkForUpdateAsync.mockRejectedValue(new Error('network'));
    expect(await checkAndFetchUpdate()).toBe('error');
  });
});
