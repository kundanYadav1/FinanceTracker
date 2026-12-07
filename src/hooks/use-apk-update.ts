import { useCallback, useRef, useState } from 'react';

import type { ApkRelease } from '@/domain/updates/release';
import { checkForApkUpdate, downloadAndInstall } from '@/services/updates/apkUpdate';

export type ApkUpdateState = 'idle' | 'checking' | 'none' | 'error' | 'available' | 'downloading' | 'failed';

export function useApkUpdate() {
  const [status, setStatus] = useState<ApkUpdateState>('idle');
  const [release, setRelease] = useState<ApkRelease | null>(null);
  const [progress, setProgress] = useState(0);
  const [dismissed, setDismissed] = useState(false);
  const busy = useRef(false);

  const check = useCallback(async () => {
    if (busy.current) return;
    setStatus('checking');
    const result = await checkForApkUpdate();
    setRelease(result.status === 'available' ? result.release : null);
    setDismissed(false);
    setStatus(result.status);
  }, []);

  const install = useCallback(async () => {
    if (!release || busy.current) return;
    busy.current = true;
    setProgress(0);
    setStatus('downloading');
    try {
      await downloadAndInstall(release, setProgress);
      // Still running means the user has not installed yet; offer it again.
      setStatus('available');
    } catch (e) {
      console.warn('App update failed', e);
      setStatus('failed');
    } finally {
      busy.current = false;
    }
  }, [release]);

  const dismiss = useCallback(() => {
    if (!busy.current) setDismissed(true);
  }, []);

  return { status, release, progress, visible: release !== null && !dismissed, check, install, dismiss };
}
