import { listDrafts, removeDraft } from './drafts';
import { readLocalCopies, removeLocalCopies } from './local-copies';
import type { SavedFigure } from './types';

/** The figures of an account that would be lost if this browser forgot them. */
export function listUnsavedFigures(owner: string): SavedFigure[] {
  const drafts = listDrafts().filter((draft) => draft.owner === owner);
  const copies = readLocalCopies().filter((copy) => copy.owner === owner && !copy.isUploaded);
  return [...drafts, ...copies.filter(({ id }) => drafts.every((draft) => draft.id !== id))];
}

/** Forgets the figures and drafts of an account, so that the next person at this computer does not find them. */
export function removeAccountCopies(owner: string): void {
  removeLocalCopies((copy) => copy.owner === owner);
  for (const draft of listDrafts()) if (draft.owner === owner) removeDraft(draft.id);
}

/** An open editor hears these events. The last change may not be written yet, and it must not be written after signing out. */
export const KEEP_WORK_NOW = 'figurism:keep-work-now';
export const FORGET_WORK = 'figurism:forget-work';
