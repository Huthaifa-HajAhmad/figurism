import { useEffect, useRef, useState } from 'react';
import { compareWork, type ComparedWork } from '@/lib/backup/compare-work';
import { MAX_BACKUP_BYTES, readBackupFile, type Backup, type BackupProblem } from '@/lib/backup/read-backup';
import { recordOpened, restoreWork, type RestoreResult } from '@/lib/backup/restore-work';

export interface ReviewedBackup {
  fileName: string;
  backup: Backup;
  compared: ComparedWork;
}

/** "unknown" is an error that nobody expected. */
export type OpeningState =
  | { step: 'choose'; problem?: BackupProblem | 'unknown' }
  | { step: 'reading' | 'done' }
  | ReviewedBackup & { step: 'review' | 'adding'; failure?: Exclude<RestoreResult, 'done' | 'cancelled'> | 'unknown' };

async function readFile(file: File): Promise<OpeningState> {
  if (file.size > MAX_BACKUP_BYTES) return { step: 'choose', problem: 'too-large' };
  const backup = await readBackupFile(new Uint8Array(await file.arrayBuffer()));
  if (typeof backup === 'string') return { step: 'choose', problem: backup };
  return { step: 'review', fileName: file.name, backup, compared: await compareWork(backup.work) };
}

/** Reads a backup file, and adds its work to this browser after the user has seen what is in it. */
export function useOpenBackup(onAdded: () => void) {
  const [state, setState] = useState<OpeningState>({ step: 'choose' });
  /** The papers and charts that the user wants from the file, although they are different here. */
  const [fromFile, setFromFile] = useState<ReadonlySet<string>>(new Set());
  const isOpen = useRef(true);
  useEffect(() => {
    isOpen.current = true;
    return () => { isOpen.current = false; };
  }, []);

  const read = (file: File) => {
    setFromFile(new Set());
    setState({ step: 'reading' });
    readFile(file).then(setState, () => setState({ step: 'choose', problem: 'unknown' }));
  };

  const add = async ({ fileName, backup, compared }: ReviewedBackup) => {
    setState({ step: 'adding', fileName, backup, compared });
    try {
      const result = await restoreWork(compared, backup.work.tables, new Set(fromFile), () => !isOpen.current);
      if (result === 'done') {
        recordOpened({ at: backup.createdAt, name: fileName }, compared, new Set(fromFile));
        onAdded();
        return setState({ step: 'done' });
      }
      if (result === 'cancelled') return;
      // The user must see what is different now, and choose again, before anything is added.
      if (result === 'changed') setFromFile(new Set());
      const latest = result === 'changed' ? await compareWork(backup.work) : compared;
      setState({ step: 'review', fileName, backup, compared: latest, failure: result });
    } catch {
      setState({ step: 'review', fileName, backup, compared, failure: 'unknown' });
    }
  };

  const choose = (id: string, isFromFile: boolean) => setFromFile((before) => {
    const after = new Set(before);
    if (isFromFile) after.add(id);
    else after.delete(id);
    return after;
  });

  return { state, read, add, fromFile, choose };
}
