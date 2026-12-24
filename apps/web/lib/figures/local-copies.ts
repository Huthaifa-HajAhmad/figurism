import { paperCopies } from '@/lib/papers/storage';
import { createLocalCopies, type LocalCopy } from '@/lib/storage/local-copies';
import { listDrafts, removeDraft } from './drafts';
import type { SavedFigure } from './types';

export const figureCopies = createLocalCopies<SavedFigure>('figurism_saved_figures_v1');
export const { read: readLocalCopies, write: writeLocalCopy } = figureCopies;

const isNotUploaded = (owner: string) => (copy: LocalCopy<unknown>) => copy.owner === owner && !copy.isUploaded;

/** The figures and papers of an account that would be lost if this browser forgot them. */
export function listUnsavedWork(owner: string): { id: string; title: string }[] {
  const drafts = listDrafts().filter((draft) => draft.owner === owner);
  const copies = readLocalCopies().filter(isNotUploaded(owner));
  return [...drafts, ...copies.filter(({ id }) => drafts.every((draft) => draft.id !== id)), ...paperCopies.read().filter(isNotUploaded(owner))];
}

/** Forgets the work of an account, so that the next person at this computer does not find it. */
export function removeAccountCopies(owner: string): void {
  figureCopies.remove((copy) => copy.owner === owner);
  paperCopies.remove((copy) => copy.owner === owner);
  for (const draft of listDrafts()) if (draft.owner === owner) removeDraft(draft.id);
}
