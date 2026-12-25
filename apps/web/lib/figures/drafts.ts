import { getPageAccount, getUserId, isSavingStopped, isShownTo } from '@/lib/storage/current-user';
import { readLocalCopies } from './local-copies';
import type { SavedFigure } from './types';

/** Work that the user has not saved yet. It never leaves this browser. "updatedAt" is the time of the last change. */
export interface Draft extends SavedFigure {
  /** The id of the account that was signed in. Drafts of guests have none. */
  owner?: string;
}

/** Each draft has its own place, so that a change in one figure does not write the others again. */
const PREFIX = 'figurism_draft_v1:';

function parseDraft(text: string | null): Draft | null {
  try {
    return text ? JSON.parse(text) : null;
  } catch (err) {
    console.error('A draft could not be read:', err);
    return null;
  }
}

export const readDraft = (id: string): Draft | null => parseDraft(localStorage.getItem(PREFIX + id));

/** All drafts in this browser, the newest first. */
export const listDrafts = (): Draft[] =>
  Object.keys(localStorage)
    .filter((key) => key.startsWith(PREFIX))
    .map((key) => parseDraft(localStorage.getItem(key)))
    .filter((draft) => draft !== null)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

/** A draft belongs to the same account as its figure, also when the session has ended in the meantime. */
const findOwner = ({ id, owner }: Draft) =>
  owner ?? readDraft(id)?.owner ?? readLocalCopies().find((copy) => copy.id === id)?.owner ?? getPageAccount();

/**
 * Stores the draft for its owner. A new draft belongs to the user who is signed in.
 * Returns false when the browser refuses, for example because its space is full, and after the user signed out.
 */
export function writeDraft(draft: Draft): boolean {
  if (isSavingStopped()) return false;
  try {
    localStorage.setItem(PREFIX + draft.id, JSON.stringify({ ...draft, owner: findOwner(draft) }));
    return true;
  } catch (err) {
    console.error('The draft could not be stored:', err);
    return false;
  }
}

export const removeDraft = (id: string) => localStorage.removeItem(PREFIX + id);

/** The draft of this figure, if this user may see it. */
export async function getOwnDraft(id: string): Promise<Draft | null> {
  const draft = readDraft(id);
  if (!draft?.owner) return draft;
  return isShownTo(draft, await getUserId()) ? draft : null;
}
