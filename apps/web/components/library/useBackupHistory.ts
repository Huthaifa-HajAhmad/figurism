import { useMemo, useSyncExternalStore } from 'react';
import { HISTORY_CHANGED, HISTORY_KEY, readHistory, type BackupHistory } from '@/lib/backup/backup-history';

function subscribe(listener: () => void) {
  window.addEventListener(HISTORY_CHANGED, listener);
  window.addEventListener('storage', listener);
  return () => {
    window.removeEventListener(HISTORY_CHANGED, listener);
    window.removeEventListener('storage', listener);
  };
}

/** The backups that this browser knows of. "text" is new after each change. */
export function useBackupHistory(userId: string | null | undefined): { history: BackupHistory; text: string | null } {
  const text = useSyncExternalStore(subscribe, () => localStorage.getItem(HISTORY_KEY), () => null);
  // The history comes from the same storage as the text, so it must be read again when the text changes.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const history = useMemo(() => readHistory(userId), [text, userId]);
  return { history, text };
}
