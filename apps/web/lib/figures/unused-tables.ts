import { tableStore } from '@/lib/storage/table-store';
import { listDrafts, readDraft, removeDraft } from './drafts';
import { figureCopies } from './local-copies';
import { inTableOrder } from './table-lock';
import { dropTable } from './tables';

const DAY = 24 * 60 * 60 * 1000;

const usedIds = () => new Set([...figureCopies.read(), ...listDrafts()].map(({ tableId }) => tableId));

/**
 * Removes these tables from this browser, except those that a chart or a draft still shows. With an owner, it also removes the tables
 * of this account. They are listed only when it is the turn of this task, so a table that was just being stored is among them.
 */
export async function forgetTables(ids: string[], owner?: string): Promise<void> {
  await inTableOrder(async () => {
    const owned = owner === undefined ? [] : await tableStore.listOf(owner).catch(() => []);
    const used = usedIds();
    await Promise.all([...new Set([...ids, ...owned])].filter((id) => !used.has(id)).map(dropTable));
  }).catch((err) => {
    console.warn('A table could not be removed from this browser:', err);
  });
}

/** Removes a draft, and its table when nothing else shows it. */
export async function discardDraft(id: string): Promise<void> {
  const draft = readDraft(id);
  removeDraft(id);
  if (draft) await forgetTables([draft.tableId]);
}

/** Removes what is left over. A young table can belong to a chart that another tab saves at this moment, so it stays. */
export async function forgetOldTables(): Promise<void> {
  await forgetTables(await tableStore.listBefore(Date.now() - DAY).catch(() => []));
}
