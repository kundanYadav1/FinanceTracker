import { useCallback, useState } from 'react';

import { applyUpdate, checkAndFetchUpdate, type UpdateStatus } from '@/services/updates/updates';

export type UpdateState = UpdateStatus | 'checking' | 'idle';

export function useUpdateCheck() {
  const [status, setStatus] = useState<UpdateState>('idle');

  const check = useCallback(async () => {
    setStatus('checking');
    setStatus(await checkAndFetchUpdate());
  }, []);

  return { status, check, apply: applyUpdate };
}
