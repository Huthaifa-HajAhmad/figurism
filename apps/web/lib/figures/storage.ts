import { createSyncedList, isSignedIn, type SavePlace } from '@/lib/storage/synced-list';
import { SavedFigure } from './types';

const saved = createSyncedList<SavedFigure>({
  localKey: 'figurism_saved_figures_v1',
  address: '/api/figures',
  one: 'figure',
  many: 'figures',
  fullMessage: 'The figure could not be saved: the browser storage is full. Delete old figures or use a smaller dataset.',
});

export const createFigureId = () => `fig_${Math.random().toString(36).substring(2, 9)}_${Date.now().toString(36)}`;

export interface FigureList {
  figures: SavedFigure[];
  /** False when the server could not be asked, so a signed-in user may have more figures than these. */
  isComplete: boolean;
}

/** Lists figures from the server and this browser. When both have a figure, the newer copy wins. */
export async function getSavedFigures(): Promise<FigureList> {
  const { items, isComplete } = await saved.list();
  return { figures: items, isComplete };
}

export const getFigureById = saved.get;

export interface SaveResult {
  figure: SavedFigure;
  /** "needs-review" is only in this browser: the user must first decide about the personal data that was found. */
  place: SavePlace | 'needs-review';
}

/** Saves in this browser and, for signed-in users, on the server. Throws when neither worked. */
export async function saveFigure(figure: SavedFigure): Promise<SaveResult> {
  let needsReview = false;
  const { item, place } = await saved.save(figure, async () => {
    const isUser = await isSignedIn();
    needsReview = isUser && !figure.dataSnapshot.isPersonalDataReviewed;
    return isUser && !needsReview;
  });
  return { figure: item, place: needsReview ? 'needs-review' : place };
}

export const deleteFigure = saved.remove;

export async function duplicateFigure(id: string): Promise<SavedFigure | null> {
  const original = await getFigureById(id);
  if (!original) return null;
  const now = new Date().toISOString();
  return (await saveFigure({ ...original, id: createFigureId(), title: `${original.title} (Copy)`, createdAt: now, updatedAt: now })).figure;
}
