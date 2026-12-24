import { SavedFigure } from './types';

const LOCAL_STORAGE_KEY = 'figurism_saved_figures_v1';

function getLocalFigures(): SavedFigure[] {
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
function setLocalFigures(figures: SavedFigure[]): boolean {
  if (typeof window === 'undefined') return false;
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(figures));
    return true;
  } catch (err) {
    console.error('Failed to save to localStorage:', err);
    return false;
  }
}

export interface FigureList {
  figures: SavedFigure[];
  /** False when the server could not be asked, so a signed-in user may have more figures than these. */
  isComplete: boolean;
}

async function getServerFigures(): Promise<FigureList> {
  try {
    const res = await fetch('/api/figures', { cache: 'no-store' });
    if (res.ok) return { figures: (await res.json()).figures, isComplete: true };
    // 401 means "not signed in". Guests have no figures on the server.
    return { figures: [], isComplete: res.status === 401 };
  } catch {
    return { figures: [], isComplete: false }; // Offline: the figures in this browser are still available.
  }
}

/** Lists figures from the server and this browser. When both have a figure, the newer copy wins. */
export async function getSavedFigures(): Promise<FigureList> {
  const { figures: serverFigures, isComplete } = await getServerFigures();
  const newestById = new Map<string, SavedFigure>();
  for (const figure of [...serverFigures, ...getLocalFigures()]) {
    const known = newestById.get(figure.id);
    if (!known || figure.updatedAt > known.updatedAt) newestById.set(figure.id, figure);
  }
  const figures = [...newestById.values()].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  return { figures, isComplete };
}

export async function getFigureById(id: string): Promise<SavedFigure | null> {
  try {
    const res = await fetch(`/api/figures/${id}`, { cache: 'no-store' });
    if (res.ok) {
      const data = await res.json();
      if (data.figure) return data.figure;
    }
  } catch {
    // Fall back to localStorage
  }
  const local = getLocalFigures();
  return local.find((f) => f.id === id) || null;
}

/** The answer of NextAuth, the sign-in library. It is empty for guests. */
async function isSignedIn(): Promise<boolean> {
  const res = await fetch('/api/auth/session', { cache: 'no-store' });
  return res.ok && Boolean((await res.json())?.user);
}

/** Returns the figure as the server stored it, or null for a guest: a guest's data must not leave the browser. */
async function saveOnServer(figure: SavedFigure): Promise<SavedFigure | null> {
  if (!(await isSignedIn())) return null;
  const res = await fetch('/api/figures', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(figure),
  });
  if (!res.ok) return null;
  const data = await res.json();
  return data.persisted ? data.figure : null;
}

/** Saves in this browser and, for signed-in users, on the server. Throws when neither worked. */
export async function saveFigure(figure: SavedFigure): Promise<SavedFigure> {
  const local = getLocalFigures();
  const existing = local.find((f) => f.id === figure.id);
  const updated: SavedFigure = {
    ...figure,
    createdAt: existing?.createdAt ?? figure.createdAt,
    updatedAt: new Date().toISOString(),
  };
  const savedLocally = setLocalFigures([updated, ...local.filter((f) => f.id !== updated.id)]);

  try {
    const savedOnServer = await saveOnServer(updated);
    if (savedOnServer) return savedOnServer;
  } catch (err) {
    console.warn('Backend sync failed:', err);
  }

  if (!savedLocally) {
    throw new Error('The figure could not be saved: the browser storage is full. Delete old figures or use a smaller dataset.');
  }
  return updated;
}

export async function deleteFigure(id: string): Promise<void> {
  const res = await fetch(`/api/figures/${id}`, { method: 'DELETE' });
  // 401 (guest) and 404 (never synced) mean the figure exists only in this browser.
  if (!res.ok && res.status !== 401 && res.status !== 404) {
    throw new Error('The figure could not be deleted from the server. Please try again.');
  }
  setLocalFigures(getLocalFigures().filter((f) => f.id !== id));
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

  return await saveFigure(newFigure);
}
