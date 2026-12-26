import { useEffect, useRef, useState } from 'react';
import { backupFileName, writeBackupFile } from '@/lib/backup/backup-file';
import { recordBackup } from '@/lib/backup/backup-history';
import { collectWork, type CollectedWork } from '@/lib/backup/collect-work';
import { downloadBlob } from '@/lib/export/save-figure';

/** "empty" means that nothing could be read, so there is no file. */
export type BackupState =
  | { step: 'ready' | 'working' | 'failed' }
  | { step: 'done' | 'empty'; collected: CollectedWork };

/** Makes the backup file and downloads it, unless the user closes the window before it is ready. */
export function useBackupDownload() {
  const [state, setState] = useState<BackupState>({ step: 'ready' });
  const isOpen = useRef(true);
  useEffect(() => {
    isOpen.current = true;
    return () => { isOpen.current = false; };
  }, []);

  const make = async () => {
    const collected = await collectWork();
    if (!isOpen.current) return;
    const { papers, charts, drafts } = collected.work;
    if (papers.length + charts.length + drafts.length === 0) return setState({ step: 'empty', collected });
    const now = new Date();
    const file = await writeBackupFile(collected.work, now);
    if (!isOpen.current) return;
    // A general type: Safari can unpack a file by itself when it is told that the file is compressed.
    downloadBlob(new Blob([file], { type: 'application/octet-stream' }), backupFileName(now));
    const isIncomplete = collected.missing.length + collected.damaged.length > 0 || !collected.isComplete;
    recordBackup({ kind: 'download', at: now.toISOString(), name: backupFileName(now), isIncomplete }, collected.work, collected.userId);
    setState({ step: 'done', collected });
  };

  return {
    state,
    download: () => {
      setState({ step: 'working' });
      make().catch(() => setState({ step: 'failed' }));
    },
  };
}
