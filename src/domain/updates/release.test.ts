import { isNewerVersion, newerApkRelease } from '@/domain/updates/release';

const url = 'https://github.com/kundanYadav1/FinanceTracker/releases/download/v1.2.0/ekosh.apk';
const response = (tag: string, assetUrl = url) => ({ tag_name: tag, assets: [{ browser_download_url: assetUrl }] });

describe('isNewerVersion', () => {
  it('compares each part as a number', () => {
    expect(isNewerVersion('v1.10.0', '1.9.0')).toBe(true);
    expect(isNewerVersion('2.0.0', '1.9.9')).toBe(true);
    expect(isNewerVersion('1.1.0', '1.1.0')).toBe(false);
    expect(isNewerVersion('1.0.9', '1.1.0')).toBe(false);
  });

  it('rejects versions it cannot read', () => {
    expect(isNewerVersion('nightly', '1.0.0')).toBe(false);
    expect(isNewerVersion('1.2.0', '')).toBe(false);
  });
});

describe('newerApkRelease', () => {
  it('returns the version and APK link of a newer release', () => {
    expect(newerApkRelease(response('v1.2.0'), '1.1.0')).toEqual({ version: '1.2.0', url });
  });

  it('ignores the installed version', () => {
    expect(newerApkRelease(response('v1.1.0'), '1.1.0')).toBeNull();
  });

  it('refuses files that are not an APK from this repository', () => {
    expect(newerApkRelease(response('v1.2.0', 'https://example.com/ekosh.apk'), '1.1.0')).toBeNull();
    expect(newerApkRelease(response('v1.2.0', url.replace('.apk', '.zip')), '1.1.0')).toBeNull();
  });

  it('ignores malformed responses', () => {
    expect(newerApkRelease(null, '1.1.0')).toBeNull();
    expect(newerApkRelease({ message: 'Not Found' }, '1.1.0')).toBeNull();
    expect(newerApkRelease({ tag_name: 'v1.2.0', assets: [null] }, '1.1.0')).toBeNull();
  });
});
