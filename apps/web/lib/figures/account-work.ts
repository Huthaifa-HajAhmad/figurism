import { forgetHistoryOf } from '@/lib/backup/backup-history';
import { paperCopies } from '@/lib/papers/storage';
import { forgetFolderOf } from '@/lib/snapshots/snapshot-settings';
import { stopSaving } from '@/lib/storage/current-user';
import type { LocalCopy } from '@/lib/storage/local-copies';
import { forgetAllColumns } from '@/lib/templates/remembered-columns';
import { listDrafts, removeDraft } from './drafts';
import { figureCopies } from './local-copies';
import { forgetTables, tablesOf } from './unused-tables';

const isNotUploaded = (owner: string) => (copy: LocalCopy<unknown>) => copy.owner === owner && !copy.isUploaded;

/** The figures and papers of an account that would be lost if this browser forgot them. */
export function listUnsavedWork(owner: string): { id: string; title: string }[] {
  const drafts = listDrafts().filter((draft) => draft.owner === owner);
  const copies = figureCopies.read().filter(isNotUploaded(owner));
  return [...drafts, ...copies.filter(({ id }) => drafts.every((draft) => draft.id !== id)), ...paperCopies.read().filter(isNotUploaded(owner))];
}

/** Forgets the work of an account, so that the next person at this computer does not find it. */
export function removeAccountCopies(owner: string): void {
  figureCopies.remove((copy) => copy.owner === owner);
  paperCopies.remove((copy) => copy.owner === owner);
  for (const draft of listDrafts()) if (draft.owner === owner) removeDraft(draft.id);
  forgetAllColumns();
}

/** An open page hears these events. The last change may not be written yet, and it must not be written after signing out. */
export const KEEP_WORK_NOW = 'figurism:keep-work-now';
export const FORGET_WORK = 'figurism:forget-work';

/** From now on, this page writes no work any more. */
export function stopWork(): void {
  stopSaving();
  window.dispatchEvent(new Event(FORGET_WORK));
}

/** The user signed out: the page stops, and the browser forgets the work of the account. The page must stay open until this is done. */
export async function forgetAccount(owner: string): Promise<void> {
  stopWork();
  const tables = [...figureCopies.read(), ...listDrafts()].filter((stored) => stored.owner === owner).map(({ tableId }) => tableId);
  removeAccountCopies(owner);
  forgetHistoryOf(owner);
  await forgetTables([...tables, ...await tablesOf(owner)]);
  await forgetFolderOf(owner);
}
