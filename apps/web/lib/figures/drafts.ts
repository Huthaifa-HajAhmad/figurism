import { getPageAccount, getUserId, isSavingStopped, isShownTo } from '@/lib/storage/current-user';
import { figureCopies } from './local-copies';
import { splitFigure, upgradeRecord } from './table-content';
import { isTableKept, keepTableFor, loadFigure } from './tables';
import type { ChartRecord, SavedFigure } from './types';

/** Work that the user has not saved yet. It never leaves this browser. "updatedAt" is the time of the last change. */
export interface Draft extends ChartRecord {
  /** The id of the account that was signed in. Drafts of guests have none. */
  owner?: string;
}

/** Each draft has its own place, so that a change in one figure does not write the others again. */
const PREFIX = 'figurism_draft_v1:';
export const draftKey = (id: string) => PREFIX + id;

function parseDraft(text: string | null): Draft | null {
  try {
    return text ? upgradeRecord<Draft>(JSON.parse(text)) : null;
  } catch (err) {
    console.error('A draft could not be read:', err);
    return null;
  }
}

export const readDraft = (id: string): Draft | null => parseDraft(localStorage.getItem(PREFIX + id));

const draftKeys = () => Object.keys(localStorage).filter((key) => key.startsWith(PREFIX));

/** True when a draft is stored that cannot be read any more. */
export const hasDamagedDraft = () => draftKeys().some((key) => parseDraft(localStorage.getItem(key)) === null);

/** All drafts in this browser, the newest first. */
export const listDrafts = (): Draft[] =>
  draftKeys()
    .map((key) => parseDraft(localStorage.getItem(key)))
    .filter((draft) => draft !== null)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

/** A draft belongs to the same account as its figure, also when the session has ended in the meantime. */
const findOwner = ({ id, owner }: { id: string; owner?: string }) =>
  owner ?? readDraft(id)?.owner ?? figureCopies.find(id)?.owner ?? getPageAccount();

/** The last version of each draft that this page wrote. A table that is stored later belongs only to that one. */
const lastWritten = new Map<string, Draft>();

/** Stores a draft whose table is in its own place already, or in the draft. Returns false when the browser refuses. */
export function storeDraft(draft: Draft): boolean {
  lastWritten.set(draft.id, draft);
  try {
    localStorage.setItem(PREFIX + draft.id, JSON.stringify(draft));
    return true;
  } catch (err) {
    console.error('The draft could not be stored:', err);
    return false;
  }
}

/** Moves the table of a draft out of the small storage, unless the draft was changed or removed in the meantime. */
export async function moveTableOfDraft(draft: Draft): Promise<void> {
  lastWritten.set(draft.id, draft);
  // Can be an earlier version or nothing: a draft with a large table does not fit into the small storage. Without the table, it does.
  const before = localStorage.getItem(PREFIX + draft.id);
  await keepTableFor(draft, draft.table!, (isKept) => {
    // Another tab can have changed or removed the draft in the meantime.
    const isCurrent = lastWritten.get(draft.id) === draft && localStorage.getItem(PREFIX + draft.id) === before;
    if (isKept && isCurrent && !isSavingStopped()) storeDraft({ ...draft, table: undefined });
  });
}

/**
 * Stores the draft for its owner at once, because the page can be closing. A new draft belongs to the user who is signed in.
 * The large storage of the browser answers only later, so a table that is not there yet stays in the draft for a moment.
 * "hasTable" says that the table was stored just now. An earlier answer can be wrong, because another tab can remove a table.
 * Returns false when the browser refuses, for example because its space is full, and after the user signed out.
 */
export function writeDraft(figure: SavedFigure & { owner?: string }, hasTable = false): boolean {
  if (isSavingStopped()) return false;
  const draft = { ...splitFigure(figure), owner: findOwner(figure) };
  if (hasTable) return storeDraft({ ...draft, table: undefined });
  // When it is too large for the small storage: the table was in the large one before, and is most likely still there.
  const isStored = storeDraft(draft) || (isTableKept(draft.tableId) && storeDraft({ ...draft, table: undefined }));
  void moveTableOfDraft(draft);
  return isStored;
}

/** Gives a draft its owner, when the server says only later who is signed in. */
export function claimDraft(id: string): void {
  const draft = readDraft(id);
  if (!draft || draft.owner || isSavingStopped()) return;
  const claimed = { ...draft, owner: findOwner(draft) };
  storeDraft(claimed);
  if (claimed.table) void moveTableOfDraft(claimed);
}

export function removeDraft(id: string): void {
  lastWritten.delete(id);
  localStorage.removeItem(PREFIX + id);
}

/** The draft of this figure with its table, if this user may see it. */
export async function getOwnDraft(id: string): Promise<SavedFigure | null> {
  const draft = readDraft(id);
  if (!draft || (draft.owner && !isShownTo(draft, await getUserId()))) return null;
  return loadFigure(draft);
}
