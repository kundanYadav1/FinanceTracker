/** APK releases are published as GitHub releases tagged `vX.Y.Z`, matching `expo.version` (ADR-0018). */
const REPOSITORY = 'kundanYadav1/FinanceTracker';

export const LATEST_RELEASE_URL = `https://api.github.com/repos/${REPOSITORY}/releases/latest`;
const DOWNLOAD_PREFIX = `https://github.com/${REPOSITORY}/releases/download/`;

export type ApkRelease = { version: string; url: string };

function parseVersion(text: string): number[] | null {
  const match = /^v?(\d+)\.(\d+)\.(\d+)$/.exec(text);
  return match ? match.slice(1).map(Number) : null;
}

export function isNewerVersion(candidate: string, installed: string): boolean {
  const a = parseVersion(candidate);
  const b = parseVersion(installed);
  if (!a || !b) return false;
  const i = a.findIndex((part, index) => part !== b[index]);
  return i >= 0 && a[i] > b[i];
}

/** Reads a GitHub "latest release" response. Returns null unless it holds a newer APK from this repository. */
export function newerApkRelease(response: unknown, installed: string): ApkRelease | null {
  const { tag_name: tag, assets } = (response ?? {}) as { tag_name?: unknown; assets?: unknown };
  if (typeof tag !== 'string' || !Array.isArray(assets) || !isNewerVersion(tag, installed)) return null;
  const url = assets
    .map((asset) => (asset as { browser_download_url?: unknown } | null)?.browser_download_url)
    .find((u): u is string => typeof u === 'string' && u.startsWith(DOWNLOAD_PREFIX) && u.endsWith('.apk'));
  return url ? { version: tag.replace(/^v/, ''), url } : null;
}
