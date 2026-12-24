import { getLastKnownUserId, getUserId, isShownTo, rememberUserId } from './current-user';
import { listDrafts, removeDraft, type Draft } from './drafts';
import { readLocalCopies, removeLocalCopies, writeLocalCopy, type LocalCopy } from './local-copies';
import { SavedFigure } from './types';

export interface FigureList {
  figures: SavedFigure[];
  /** False when the server could not be asked, so a signed-in user may have more figures than these. */
  isComplete: boolean;
  /** Changes in this browser that were never saved. */
  drafts: Draft[];
}

interface ServerFigures extends Pick<FigureList, 'figures' | 'isComplete'> {
  /** The signed-in user, or null for a guest. It is missing when the server could not be asked. */
  userId?: string | null;
}

async function getServerFigures(): Promise<ServerFigures> {
  try {
    const res = await fetch('/api/figures', { cache: 'no-store' });
    if (res.ok) {
      const { figures, userId = null } = await res.json();
      rememberUserId(userId);
      return { figures, isComplete: true, userId };
    }
    // 401 means "not signed in". Guests have no figures on the server.
    return res.status === 401 ? { figures: [], isComplete: true, userId: null } : { figures: [], isComplete: false };
  } catch {
    return { figures: [], isComplete: false }; // Offline: the figures in this browser are still available.
  }
}

/** Lists figures from the server and this browser. When both have a figure, the newer copy wins. */
export async function getSavedFigures(): Promise<FigureList> {
  const { figures: serverFigures, isComplete, userId = await getUserId() } = await getServerFigures();
  const newestById = new Map<string, SavedFigure>(serverFigures.map((figure) => [figure.id, figure]));
  // The account had this version and does not have it any more: the figure was deleted on another computer.
  if (userId && isComplete) removeLocalCopies(({ id, owner, isUploaded }) => owner === userId && Boolean(isUploaded) && !newestById.has(id));

  for (const copy of readLocalCopies().filter((local) => isShownTo(local, userId))) {
    const known = newestById.get(copy.id);
    if (!known || copy.updatedAt > known.updatedAt) newestById.set(copy.id, copy);
  }
  const figures = [...newestById.values()].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  return { figures, isComplete, drafts: listDrafts().filter((draft) => isShownTo(draft, userId)) };
}

/** Gives null when the server says that it does not have the figure, and undefined when it could not be asked. */
async function getServerFigure(id: string): Promise<SavedFigure | null | undefined> {
  try {
    const res = await fetch(`/api/figures/${id}`, { cache: 'no-store' });
    if (res.ok) return (await res.json()).figure ?? null;
    return res.status === 404 ? null : undefined;
  } catch {
    return undefined; // Offline: the copy in this browser is still available.
  }
}

/** The copy in this browser, if this user may see it. */
async function getOwnCopy(id: string): Promise<LocalCopy | null> {
  const copy = readLocalCopies().find((local) => local.id === id);
  if (!copy) return null;
  const userId = copy.owner === undefined ? undefined : await getUserId();
  return isShownTo(copy, userId) ? copy : null;
}

/** Opens the newer copy, like the list: this browser can hold work that the server could not store. */
export async function getFigureById(id: string): Promise<SavedFigure | null> {
  const [onServer, local] = await Promise.all([getServerFigure(id), getOwnCopy(id)]);
  if (local?.isUploaded && onServer === null) return null; // Deleted on another computer.
  if (!onServer || !local) return onServer ?? local;
  return local.updatedAt > onServer.updatedAt ? local : onServer;
}

export interface SaveResult {
  figure: SavedFigure;
  /**
   * "browser" for guests, and also when the server could not store the figure of a signed-in user.
   * "needs-review" is only in this browser too: the user must first decide about the personal data that was found.
   * "too-large" is only in this browser because the server refuses figures of this size.
   */
  place: 'account' | 'browser' | 'needs-review' | 'too-large';
}

async function sendToServer(figure: SavedFigure): Promise<SaveResult> {
  const res = await fetch('/api/figures', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(figure),
  });
  if (!res.ok) return { figure, place: res.status === 413 ? 'too-large' : 'browser' };
  const data = await res.json();
  return data.persisted ? { figure: data.figure, place: 'account' } : { figure, place: 'browser' };
}

/** A guest's data must not leave the browser, and neither must personal data that the user has not decided about. */
async function saveToAccount(figure: SavedFigure, userId: string | null | undefined): Promise<SaveResult> {
  if (!userId) return { figure, place: 'browser' };
  if (!figure.dataSnapshot.isPersonalDataReviewed) return { figure, place: 'needs-review' };
  return sendToServer(figure).catch((err): SaveResult => {
    console.warn('Backend sync failed:', err);
    return { figure, place: 'browser' };
  });
}

/** Saves in this browser and, for signed-in users, on the server. Throws when neither worked. */
export async function saveFigure(figure: SavedFigure): Promise<SaveResult> {
  const existing = readLocalCopies().find((f) => f.id === figure.id);
  // The clock of this computer can be slow. The new version must still count as newer than the one before.
  const now = Math.max(Date.now(), existing ? Date.parse(existing.updatedAt) + 1 : 0);
  const updated: SavedFigure = {
    ...figure,
    createdAt: existing?.createdAt ?? figure.createdAt,
    updatedAt: new Date(now).toISOString(),
  };
  // The copy is written before the first request, so that a slow server cannot lose the work.
  writeLocalCopy(updated, { owner: existing?.owner ?? getLastKnownUserId() ?? undefined });

  const userId = await getUserId();
  const result = await saveToAccount(updated, userId);
  // After a save on the server, the copy gets the time of the server. The clock of this computer can be wrong,
  // and an old copy would then look newer than later changes from another computer.
  const isUploaded = result.place === 'account';
  // When the session has ended, the figure still belongs to its account and not to the next guest.
  const owner = (isUploaded ? userId : existing?.owner ?? userId) ?? undefined;
  const isInBrowser = writeLocalCopy(result.figure, { owner, isUploaded });
  // An old copy that stayed there could hide the version in the account.
  if (!isInBrowser && isUploaded) removeLocalCopies(({ id }) => id === figure.id);
  if (!isInBrowser && !isUploaded) {
    throw new Error('The figure could not be saved: the browser storage is full. Delete old figures or use a smaller dataset.');
  }
  return result;
}

export async function deleteFigure(id: string): Promise<void> {
  const res = await fetch(`/api/figures/${id}`, { method: 'DELETE' });
  // 401 (guest) and 404 (never synced) mean the figure exists only in this browser.
  if (!res.ok && res.status !== 401 && res.status !== 404) {
    throw new Error('The figure could not be deleted from the server. Please try again.');
  }
  removeLocalCopies((copy) => copy.id === id);
  removeDraft(id);
}

export async function duplicateFigure(id: string): Promise<SavedFigure | null> {
  const original = await getFigureById(id);
  if (!original) return null;

  const newFigure: SavedFigure = {
    ...original,
    id: 'fig_' + Math.random().toString(36).substring(2, 9) + '_' + Date.now().toString(36),
    title: `${original.title} (Copy)`,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  return (await saveFigure(newFigure)).figure;
}
