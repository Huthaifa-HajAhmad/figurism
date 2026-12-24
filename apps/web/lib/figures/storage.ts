import { isShownTo } from '@/lib/storage/current-user';
import { createSyncedList, type SavePlace } from '@/lib/storage/synced-list';
import { listDrafts, removeDraft, type Draft } from './drafts';
import { figureCopies } from './local-copies';
import { SavedFigure } from './types';

const saved = createSyncedList<SavedFigure>({
  copies: figureCopies,
  address: '/api/figures',
  one: 'figure',
  many: 'figures',
  needsReview: (figure) => !figure.dataSnapshot.isPersonalDataReviewed,
  fullMessage: 'The figure could not be saved: the browser storage is full. Delete old figures or use a smaller dataset.',
});

export const createFigureId = () => `fig_${Math.random().toString(36).substring(2, 9)}_${Date.now().toString(36)}`;

export interface FigureList {
  figures: SavedFigure[];
  /** False when the server could not be asked, so a signed-in user may have more figures than these. */
  isComplete: boolean;
  /** Changes in this browser that were never saved. */
  drafts: Draft[];
}

export async function getSavedFigures(): Promise<FigureList> {
  const { items, isComplete, userId } = await saved.list();
  return { figures: items, isComplete, drafts: listDrafts().filter((draft) => isShownTo(draft, userId)) };
}

export const getFigureById = saved.get;

export interface SaveResult {
  figure: SavedFigure;
  place: SavePlace;
}

/** Saves in this browser and, for signed-in users, on the server. Throws when neither worked. */
export async function saveFigure(figure: SavedFigure): Promise<SaveResult> {
  const { item, place } = await saved.save(figure);
  return { figure: item, place };
}

export async function deleteFigure(id: string): Promise<void> {
  await saved.remove(id);
  removeDraft(id);
}

export async function duplicateFigure(id: string): Promise<SavedFigure | null> {
  const original = await getFigureById(id);
  if (!original) return null;
  const now = new Date().toISOString();
  return (await saveFigure({ ...original, id: createFigureId(), title: `${original.title} (Copy)`, createdAt: now, updatedAt: now })).figure;
}
