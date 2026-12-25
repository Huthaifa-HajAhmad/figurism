import { listDrafts, moveTableOfDraft } from './drafts';
import { figureCopies } from './local-copies';
import { keepTableFor } from './tables';

/**
 * Moves tables out of the small storage of the browser. They are there when an earlier version of the app stored them,
 * or when the page closed before the large storage answered.
 */
export async function moveTables(): Promise<void> {
  const copies = figureCopies.read().filter(({ table }) => table);
  for (const moved of copies) {
    await keepTableFor(moved, moved.table!, (isKept) => {
      if (isKept) figureCopies.update((copy) => (copy.tableId === moved.tableId ? { ...copy, table: undefined } : copy));
    });
  }
  await Promise.all(listDrafts().filter(({ table }) => table).map(moveTableOfDraft));
}
