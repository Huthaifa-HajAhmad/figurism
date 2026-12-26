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

/** The content of a backup file: JSON text, made smaller with gzip. The browser does that beside the page, so the page does not stop. */
export async function writeBackupFile(work: Work, createdAt: Date): Promise<Uint8Array<ArrayBuffer>> {
  const text = JSON.stringify({ app: 'figurism', version: BACKUP_VERSION, createdAt: createdAt.toISOString(), ...work });
  const packed = new Response(text).body!.pipeThrough(new CompressionStream('gzip'));
  return new Uint8Array(await new Response(packed).arrayBuffer());
}

/** The day on the clock of the user, for example "2026-12-26". */
export function dayOf(date: Date): string {
  const [month, day] = [date.getMonth() + 1, date.getDate()].map((part) => String(part).padStart(2, '0'));
  return `${date.getFullYear()}-${month}-${day}`;
}

export const backupFileName = (date: Date) => `figurism-backup-${dayOf(date)}.figurism`;
