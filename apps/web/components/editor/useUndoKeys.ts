import { useEffect } from 'react';

/** An open window covers the page, so its keys must not change what is behind it. */
const HAS_OWN_KEYS = 'dialog, dialog *, textarea, [contenteditable], input:not([type]), input[type=text], input[type=number], input[type=search]';

/** Ctrl or Cmd + Z means undo. Ctrl + Shift + Z and Ctrl + Y mean redo. */
function readUndoKey(event: KeyboardEvent): 'undo' | 'redo' | null {
  // AltGr counts as Ctrl + Alt on Windows and writes special characters.
  if (!(event.ctrlKey || event.metaKey) || event.altKey) return null;
  const key = event.key.toLowerCase();
  if (key === 'z') return event.shiftKey ? 'redo' : 'undo';
  return key === 'y' ? 'redo' : null;
}

/** Text fields have their own undo in the browser, so the keys belong to them while the user types. */
export function useUndoKeys(undo: () => void, redo: () => void) {
  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      const action = readUndoKey(event);
      if (!action || (event.target instanceof Element && event.target.matches(HAS_OWN_KEYS))) return;
      event.preventDefault();
      if (action === 'undo') undo();
      else redo();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [undo, redo]);
}
