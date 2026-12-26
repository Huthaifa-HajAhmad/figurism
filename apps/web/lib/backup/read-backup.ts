import { checksumOf, writeTableText } from '@/lib/figures/table-content';
import type { ChartRecord, TableContent } from '@/lib/figures/types';
import { BACKUP_VERSION, type Work } from './backup-file';
import { backupSchema, readChart, readPaper } from './backup-schema';

/** Just below the longest text that Chrome can hold. A small file can unpack to an enormous one, which would stop the browser. */
export const MAX_BACKUP_BYTES = 500 * 1024 * 1024;

export type BackupProblem = 'other-file' | 'damaged' | 'newer' | 'too-large';

export interface Backup {
  createdAt: string;
  work: Work;
  /** The titles of papers and charts that this app does not understand. They are not in "work". */
  unreadable: string[];
}

/** Every gzip file starts with these two bytes. */
const isGzip = (bytes: Uint8Array) => bytes[0] === 0x1f && bytes[1] === 0x8b;

/** The text of the file. The browser compares the check number at the end of the file, and throws when a byte is wrong or missing. */
async function unpack(bytes: Uint8Array<ArrayBuffer>, limit: number): Promise<string | null> {
  const reader = new Response(bytes).body!.pipeThrough(new DecompressionStream('gzip')).getReader();
  const decoder = new TextDecoder();
  const parts: string[] = [];
  let size = 0;
  for (let next = await reader.read(); !next.done; next = await reader.read()) {
    size += next.value.length;
    if (size > limit) {
      await reader.cancel();
      return null;
    }
    parts.push(decoder.decode(next.value, { stream: true }));
  }
  return parts.join('') + decoder.decode();
}

function parseJson(text: string): Record<string, unknown> | null {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

const isSound = ([id, table]: [string, TableContent]) => checksumOf(writeTableText(table)) === id;

const titleOf = (value: unknown) => {
  const title = (value as { title?: unknown } | null)?.title;
  return typeof title === 'string' && title.trim() ? title : 'Untitled';
};

/** Checks the papers and charts one by one. */
function readWork({ papers, charts, drafts, tables }: Record<'papers' | 'charts' | 'drafts', unknown[]> & Pick<Work, 'tables'>) {
  const unreadable = new Set<string>();
  const readAll = <Item>(values: unknown[], read: (value: unknown) => Item | null) => values.flatMap((value) => {
    const item = read(value);
    if (!item) unreadable.add(titleOf(value));
    return item ?? [];
  });
  const readWithTable = (value: unknown): ChartRecord | null => {
    const chart = readChart(value);
    return chart && tables[chart.tableId] ? chart : null;
  };
  const work: Work = { papers: readAll(papers, readPaper), charts: readAll(charts, readWithTable), drafts: readAll(drafts, readWithTable), tables };
  return { work, unreadable: [...unreadable] };
}

/** Reads and checks the whole file. It changes nothing in the browser. */
export async function readBackupFile(bytes: Uint8Array<ArrayBuffer>, limit = MAX_BACKUP_BYTES): Promise<Backup | BackupProblem> {
  if (!isGzip(bytes)) return 'other-file';
  let text: string | null;
  try {
    text = await unpack(bytes, limit);
  } catch {
    return 'damaged';
  }
  if (text === null) return 'too-large';
  const content = parseJson(text);
  if (content?.app !== 'figurism') return 'other-file';
  if (typeof content.version === 'number' && content.version > BACKUP_VERSION) return 'newer';
  const backup = backupSchema.safeParse(content).data;
  if (!backup || !Object.entries(backup.tables).every(isSound)) return 'damaged';
  return { createdAt: backup.createdAt, ...readWork(backup) };
}
