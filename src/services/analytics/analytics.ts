import * as SecureStore from 'expo-secure-store';
import PostHog from 'posthog-react-native';

/**
 * Anonymous usage counting (PostHog). Deliberately minimal: one `app_opened` event per launch, no
 * user identity, no screen/touch capture, and never any financial data. Off entirely when no key is
 * configured (EXPO_PUBLIC_POSTHOG_KEY) or when the user opts out in Settings → Privacy.
 */
const KEY = process.env.EXPO_PUBLIC_POSTHOG_KEY;
const HOST = process.env.EXPO_PUBLIC_POSTHOG_HOST ?? 'https://us.i.posthog.com';
const OPT_OUT_KEY = 'kosh.analytics.optout';

let client: PostHog | null = null;

export const analyticsAvailable = (): boolean => !!KEY;

async function readOptOut(): Promise<boolean> {
  try {
    return (await SecureStore.getItemAsync(OPT_OUT_KEY)) === '1';
  } catch {
    return false;
  }
}

export async function isAnalyticsEnabled(): Promise<boolean> {
  return analyticsAvailable() && !(await readOptOut());
}

/** Call once at startup. Never throws: analytics must not affect the app. */
export async function initAnalytics(): Promise<void> {
  try {
    if (!KEY || client || (await readOptOut())) return;
    client = new PostHog(KEY, {
      host: HOST,
      captureAppLifecycleEvents: false,
      disableGeoip: true,
      flushAt: 1,
    });
    client.capture('app_opened');
  } catch (e) {
    client = null;
    console.warn('Analytics init failed', e);
  }
}

export async function setAnalyticsEnabled(enabled: boolean): Promise<void> {
  try {
    await SecureStore.setItemAsync(OPT_OUT_KEY, enabled ? '0' : '1');
    if (!enabled) {
      await client?.optOut();
      client = null;
    } else {
      await initAnalytics();
    }
  } catch (e) {
    console.warn('Analytics setting failed', e);
  }
}
