import { gzipSync, strToU8 } from 'fflate';
import type { ChartRecord, TableContent } from '@/lib/figures/types';
import type { Paper } from '@/lib/papers/paper';

/** Raise it when an older version of the app could not read a new file correctly. */
export const BACKUP_VERSION = 1;

/** The work of a user. Charts and drafts name their table, and each table is there once, under its checksum. */
export interface Work {
  papers: Paper[];
  charts: ChartRecord[];
  /** Changes that the user has not saved yet. A draft can have the id of a saved chart. */
  drafts: ChartRecord[];
  tables: Record<string, TableContent>;
}

/** The content of a backup file: JSON text, made smaller with gzip. */
export const writeBackupFile = (work: Work, createdAt: Date): Uint8Array<ArrayBuffer> =>
  gzipSync(strToU8(JSON.stringify({ app: 'figurism', version: BACKUP_VERSION, createdAt: createdAt.toISOString(), ...work }))) as Uint8Array<ArrayBuffer>;

/** The name has the day on the clock of the user. */
export function backupFileName(date: Date): string {
  const [month, day] = [date.getMonth() + 1, date.getDate()].map((part) => String(part).padStart(2, '0'));
  return `figurism-backup-${date.getFullYear()}-${month}-${day}.figurism`;
}
