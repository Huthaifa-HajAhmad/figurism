import React, { useEffect, useRef } from 'react';
import type { useLibrary } from '@/components/papers/useLibrary';
import { SnapshotStatus } from '@/components/snapshots/SnapshotStatus';
import { dismissSuggestion } from '@/lib/backup/backup-history';
import { listWork, suggestBackup } from '@/lib/backup/work-status';
import { BackupSuggestion } from './BackupSuggestion';
import { useBackupHistory } from './useBackupHistory';
import { WorkOverview } from './WorkOverview';

/** How safe the work of the user is: snapshots, a suggestion to make a backup, and the list of everything. */
export function WorkSafety({ library, onDownload }: { library: ReturnType<typeof useLibrary>; onDownload: () => void }) {
  const { papers, charts, drafts, userId, reload } = library;
  const { history, text } = useBackupHistory(userId);

  // A snapshot can hold changes from another tab that this page has not loaded yet.
  const shownText = useRef(text);
  useEffect(() => {
    if (shownText.current === text) return;
    shownText.current = text;
    void reload();
  }, [text, reload]);

  const items = listWork(library, history, userId);
  const suggestion = suggestBackup(items, history, Date.now());
  return (
    <>
      {suggestion && <BackupSuggestion suggestion={suggestion} onDownload={onDownload} onDismiss={() => dismissSuggestion(userId, new Date())} />}
      <SnapshotStatus hasWork={items.length > 0} />
      {items.length > 0 && <WorkOverview items={items} work={{ papers, charts, drafts }} backups={history.backups} />}
    </>
  );
}
