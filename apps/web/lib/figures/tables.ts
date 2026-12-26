import { askServer, UPLOAD_SECONDS } from '@/lib/storage/ask-server';
import { getPageAccount, isSavingStopped } from '@/lib/storage/current-user';
import { tableStore } from '@/lib/storage/table-store';
import { inTableOrder } from './table-lock';
import { joinFigure, writeTableText } from './table-content';
import type { ChartRecord, SavedFigure, TableContent } from './types';

/** The tables that this page stored, or found in the storage. */
const kept = new Set<string>();
export const isTableKept = (id: string) => kept.has(id);

/** Stores a table in this browser. Returns false when the browser refuses. */
async function keepTable(id: string, table: TableContent, owner: string | undefined): Promise<boolean> {
  try {
    // Another tab can delete a table, so the storage is asked each time.
    const isThere = await tableStore.has(id);
    if (isSavingStopped()) return false;
    if (!isThere) await tableStore.write({ id, text: writeTableText(table), owner: owner ?? getPageAccount() ?? '', keptAt: Date.now() });
    kept.add(id);
    return true;
  } catch (err) {
    console.warn('The browser could not store the table by itself:', err);
    kept.delete(id);
    return false;
  }
}

/**
 * Stores a table, and then at once what points to it. "write" gets false when the browser could not store the table,
 * and it must write its part before it waits for anything. No table is removed in between.
 */
export async function keepTableFor<Result>({ tableId, owner }: { tableId: string; owner?: string }, table: TableContent, write: (isKept: boolean) => Result): Promise<Result> {
  let result!: Result;
  await inTableOrder(async () => { result = write(await keepTable(tableId, table, owner)); });
  return result;
}

/** True when this browser has exactly this table. */
export const isTableSound = async (id: string, table: TableContent): Promise<boolean> =>
  (await tableStore.read(id).catch(() => null)) === writeTableText(table);

/**
 * Stores several tables, and then at once what points to them. "write" gives false when it could not write its part.
 * When one step fails, the new tables are removed again and the answer is false. A damaged table is replaced.
 */
export async function keepAllTables(tables: [id: string, table: TableContent][], write: () => Promise<boolean>): Promise<boolean> {
  let isDone = false;
  await inTableOrder(async () => {
    const added: string[] = [];
    try {
      for (const [id, table] of tables) {
        if (await isTableSound(id, table)) continue;
        await tableStore.write({ id, text: writeTableText(table), owner: getPageAccount() ?? '', keptAt: Date.now() });
        added.push(id);
        recent.delete(id);
      }
      isDone = await write();
    } catch (err) {
      console.warn('The browser could not store all tables:', err);
    }
    if (!isDone) await Promise.all(added.map(dropTable));
  });
  return isDone;
}

export async function dropTable(id: string): Promise<void> {
  kept.delete(id);
  recent.delete(id);
  await tableStore.remove(id);
}

/** Null when the server does not have the table or does not answer. */
async function fetchTable(id: string): Promise<string | null> {
  const res = await askServer(`/api/tables/${id}`, {}, UPLOAD_SECONDS);
  return res.ok ? res.text() : null;
}

async function loadTable(id: string): Promise<TableContent | null> {
  try {
    const text = (await tableStore.read(id).catch(() => null)) ?? (await fetchTable(id));
    return text === null ? null : JSON.parse(text);
  } catch (err) {
    console.warn('The table could not be loaded:', err);
    return null;
  }
}

/** The tables that were read last. Charts of the same table share one object, and an old one makes room for a new one. */
const recent = new Map<string, Promise<TableContent | null>>();
const MOST_RECENT = 30;

/** The table of a chart, or null when it cannot be loaded now. */
export async function readTable({ tableId, table }: Pick<ChartRecord, 'tableId' | 'table'>): Promise<TableContent | null> {
  if (table) return table;
  const loading = recent.get(tableId) ?? loadTable(tableId);
  recent.delete(tableId);
  recent.set(tableId, loading);
  if (recent.size > MOST_RECENT) recent.delete(recent.keys().next().value!);
  const content = await loading;
  // The server can answer again later.
  if (!content) recent.delete(tableId);
  return content;
}

/** The chart with its table, or null when the table cannot be loaded now. */
export async function loadFigure(record: ChartRecord): Promise<SavedFigure | null> {
  const table = await readTable(record);
  return table && joinFigure(record, table);
}
