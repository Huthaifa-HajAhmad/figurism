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

function setLocalFigures(figures: SavedFigure[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(figures));
  } catch (err) {
    console.error('Failed to save to localStorage:', err);
  }
}

export async function getSavedFigures(): Promise<SavedFigure[]> {
  try {
    const res = await fetch('/api/figures', { cache: 'no-store' });
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data.figures) && data.figures.length > 0) {
        return data.figures;
      }
    }
  } catch {
    // Fall back to localStorage
  }
  return getLocalFigures();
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

export async function saveFigure(figure: SavedFigure): Promise<SavedFigure> {
  const updated: SavedFigure = {
    ...figure,
    updatedAt: new Date().toISOString(),
  };

  // 1. Always update localStorage for instant availability
  const local = getLocalFigures();
  const existingIndex = local.findIndex((f) => f.id === updated.id);
  if (existingIndex >= 0) {
    local[existingIndex] = updated;
  } else {
    local.unshift(updated);
  }
  setLocalFigures(local);

  // 2. Try to sync to backend API
  try {
    const res = await fetch('/api/figures', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updated),
    });
    if (res.ok) {
      const data = await res.json();
      if (data.figure) return data.figure;
    }
  } catch (err) {
    console.warn('Backend sync failed, saved locally:', err);
  }

  return updated;
}

export async function deleteFigure(id: string): Promise<void> {
  // 1. Delete from local storage
  const local = getLocalFigures();
  const filtered = local.filter((f) => f.id !== id);
  setLocalFigures(filtered);

  // 2. Try to delete from API
  try {
    await fetch(`/api/figures/${id}`, { method: 'DELETE' });
  } catch (err) {
    console.warn('Backend delete failed:', err);
  }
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
