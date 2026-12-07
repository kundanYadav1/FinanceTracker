import { createHash as mockCreateHash, randomBytes as mockRandomBytes } from 'crypto';

import {
  changePin,
  changeSecret,
  clearPin,
  getLockedUntil,
  getSecretMethod,
  hasPin,
  removePin,
  setPin,
  setSecret,
  verifyPin,
} from './pinService';

const mockStore = new Map<string, string>();

jest.mock('expo-secure-store', () => ({
  getItemAsync: async (k: string) => mockStore.get(k) ?? null,
  setItemAsync: async (k: string, v: string) => void mockStore.set(k, v),
  deleteItemAsync: async (k: string) => void mockStore.delete(k),
}));
jest.mock('expo-crypto', () => ({
  CryptoDigestAlgorithm: { SHA256: 'SHA-256' },
  digestStringAsync: async (_a: string, s: string) => mockCreateHash('sha256').update(s).digest('hex'),
  getRandomBytesAsync: async (n: number) => new Uint8Array(mockRandomBytes(n)),
}));

beforeEach(() => mockStore.clear());

describe('pinService', () => {
  it('stores only a salted hash, never the PIN', async () => {
    await setPin('2468');
    const raw = [...mockStore.values()].join('');
    expect(raw).not.toContain('2468');
    expect(await hasPin()).toBe(true);
  });

  it('rejects malformed PINs', async () => {
    await expect(setPin('12')).rejects.toThrow();
    expect(await hasPin()).toBe(false);
  });

  it('verifies the right PIN and rejects a wrong one with attempts left', async () => {
    await setPin('2468');
    expect(await verifyPin('2468')).toEqual({ ok: true });
    const wrong = await verifyPin('0000');
    expect(wrong).toMatchObject({ ok: false, reason: 'wrong', remainingAttempts: 4 });
  });

  it('locks out after 5 wrong attempts, persists it, and unlocks after the delay', async () => {
    await setPin('2468');
    const t0 = 1_000_000;
    for (let i = 0; i < 4; i += 1) await verifyPin('1111', t0);
    const fifth = await verifyPin('1111', t0);
    expect(fifth).toMatchObject({ ok: false, reason: 'wrong', remainingAttempts: 0, lockedUntil: t0 + 30_000 });

    // Even the correct PIN is refused during lockout.
    expect(await verifyPin('2468', t0 + 1000)).toMatchObject({ ok: false, reason: 'locked' });
    expect(await getLockedUntil(t0 + 1000)).toBe(t0 + 30_000);

    expect(await verifyPin('2468', t0 + 30_001)).toEqual({ ok: true });
    expect(await getLockedUntil(t0 + 30_001)).toBe(0);
  });

  it('resets the failure counter after a success', async () => {
    await setPin('2468');
    await verifyPin('1111');
    await verifyPin('1111');
    await verifyPin('2468');
    expect(await verifyPin('1111')).toMatchObject({ remainingAttempts: 4 });
  });

  it('changePin and removePin require the current PIN', async () => {
    await setPin('2468');
    expect(await changePin('9999', '1357')).toMatchObject({ ok: false });
    expect(await verifyPin('2468')).toEqual({ ok: true });

    expect(await changePin('2468', '1357')).toEqual({ ok: true });
    expect(await verifyPin('1357')).toEqual({ ok: true });

    expect(await removePin('0000')).toMatchObject({ ok: false });
    expect(await hasPin()).toBe(true);
    expect(await removePin('1357')).toEqual({ ok: true });
    expect(await hasPin()).toBe(false);
  });

  it('reports no-pin when none is set and clearPin removes it', async () => {
    expect(await verifyPin('1357')).toEqual({ ok: false, reason: 'no-pin' });
    await setPin('2468');
    await clearPin();
    expect(await hasPin()).toBe(false);
  });

  it('stores a pattern as a hash and verifies it with the same lockout rules', async () => {
    await setSecret('pattern', '03678');
    expect(await getSecretMethod()).toBe('pattern');
    expect([...mockStore.values()].join('')).not.toContain('03678');
    expect(await verifyPin('03678')).toEqual({ ok: true });
    expect(await verifyPin('0367')).toMatchObject({ ok: false, reason: 'wrong', remainingAttempts: 4 });
  });

  it('rejects patterns that are too short or reuse a dot', async () => {
    await expect(setSecret('pattern', '012')).rejects.toThrow();
    await expect(setSecret('pattern', '01210')).rejects.toThrow();
    await expect(setSecret('pattern', '0129')).rejects.toThrow();
    expect(await hasPin()).toBe(false);
  });

  it('treats secrets saved before patterns existed as PINs', async () => {
    await setPin('2468');
    const [key, raw] = [...mockStore.entries()][0];
    const { method: _method, ...legacy } = JSON.parse(raw);
    mockStore.set(key, JSON.stringify(legacy));
    expect(await getSecretMethod()).toBe('pin');
    expect(await verifyPin('2468')).toEqual({ ok: true });
  });

  it('switches from a PIN to a pattern only with the current PIN', async () => {
    await setPin('2468');
    expect(await changeSecret('0000', 'pattern', '2648')).toMatchObject({ ok: false });
    expect(await getSecretMethod()).toBe('pin');
    expect(await changeSecret('2468', 'pattern', '2648')).toEqual({ ok: true });
    expect(await getSecretMethod()).toBe('pattern');
    expect(await verifyPin('2648')).toEqual({ ok: true });
  });

  it('has no method when nothing is stored', async () => {
    expect(await getSecretMethod()).toBeNull();
  });
});
