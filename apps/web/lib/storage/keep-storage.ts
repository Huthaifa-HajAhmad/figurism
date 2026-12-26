const ASKED_KEY = 'figurism_asked_to_keep_v1';
const WEEK = 7 * 24 * 60 * 60 * 1000;

let openQuestion: Promise<boolean | null> | null = null;

/**
 * Asks the browser not to clear the work by itself when the disk is nearly full. Returns whether it agreed, or null when it does not say.
 * Firefox asks the user, so the app asks once a week at most. Other browsers decide themselves, and can agree later.
 */
export function askToKeepWork(): Promise<boolean | null> {
  openQuestion ??= ask().finally(() => { openQuestion = null; });
  return openQuestion;
}

async function ask(): Promise<boolean | null> {
  const storage = navigator.storage as StorageManager | undefined;
  if (!storage?.persist) return null;
  if (await storage.persisted()) return true;
  const askedAt = Number(localStorage.getItem(ASKED_KEY));
  if (Date.now() - askedAt < WEEK) return false;
  try {
    localStorage.setItem(ASKED_KEY, String(Date.now()));
  } catch {
    return false; // Without this note, the app would ask on every visit.
  }
  return storage.persist();
}
