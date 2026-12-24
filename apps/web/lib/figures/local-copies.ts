import { listDrafts, removeDraft } from './drafts';
import type { SavedFigure } from './types';

const LOCAL_STORAGE_KEY = 'figurism_saved_figures_v1';

/** What this browser knows about its own copy of a figure. */
export interface CopyState {
  /** The id of the account that the figure belongs to. Figures of guests have none. */
  owner?: string;
  /** True when the account has exactly this version. */
  isUploaded?: boolean;
}

export type LocalCopy = SavedFigure & CopyState;

export function readLocalCopies(): LocalCopy[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (err) {
    console.error('Failed to read from localStorage:', err);
    return [];
  }
}

/** Returns false when the browser refuses to store the figures, for example because its space is full. */
function writeLocalCopies(copies: LocalCopy[]): boolean {
  if (typeof window === 'undefined') return false;
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(copies));
    return true;
  } catch (err) {
    console.error('Failed to save to localStorage:', err);
    return false;
  }
}

/** Stores one figure in place of its older copy. Returns false when the browser refuses. */
export function writeLocalCopy(figure: SavedFigure, { owner, isUploaded }: CopyState): boolean {
  return writeLocalCopies([{ ...figure, owner, isUploaded }, ...readLocalCopies().filter(({ id }) => id !== figure.id)]);
}

export function removeLocalCopies(isRemoved: (copy: LocalCopy) => boolean): void {
  writeLocalCopies(readLocalCopies().filter((copy) => !isRemoved(copy)));
}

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
