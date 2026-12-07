import { BottomSheet, Button, KText, ProgressBar } from '@/components/kosh/kosh';
import type { useApkUpdate } from '@/hooks/use-apk-update';

export function ApkUpdateSheet({ update, hidden }: { update: ReturnType<typeof useApkUpdate>; hidden?: boolean }) {
  const downloading = update.status === 'downloading';
  return (
    <BottomSheet visible={update.visible && !hidden} title="New version available" onClose={update.dismiss}>
      <KText variant="body">
        eKosh {update.release?.version} is ready to install. Android will ask you to confirm, and the first time to allow
        installs from eKosh. Do not uninstall the app: your data stays when you install over it.
      </KText>
      {downloading ? (
        <ProgressBar label="Downloading" value={update.progress} kind="goal" status="Keep eKosh open" />
      ) : null}
      {update.status === 'failed' ? (
        <KText variant="body" accessibilityRole="alert">
          The update could not be downloaded or opened. Check your connection and try again.
        </KText>
      ) : null}
      <Button block disabled={downloading} onPress={() => void update.install()}>
        {update.status === 'failed' ? 'Try again' : 'Download and install'}
      </Button>
      {downloading ? null : (
        <Button block variant="ghost" onPress={update.dismiss}>
          Later
        </Button>
      )}
    </BottomSheet>
  );
}
