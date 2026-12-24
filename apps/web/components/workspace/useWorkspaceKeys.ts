import { useEffect, useRef } from 'react';

/** Places where a letter means text, or where another window has the keyboard. */
const HAS_OWN_KEYS = 'textarea, select, [contenteditable], dialog, dialog *, input:not([type=range], [type=checkbox], [type=color])';

interface WorkspaceKeys {
  /** The action for each key. The names are small letters. */
  actions: Record<string, () => void>;
  onEscape: () => void;
  /** Single keys can disturb people who use speech input, so they can be switched off. */
  isOn: boolean;
}

export function useWorkspaceKeys(keys: WorkspaceKeys) {
  const latest = useRef(keys);
  useEffect(() => {
    latest.current = keys;
  });

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.target instanceof Element && event.target.matches(HAS_OWN_KEYS)) return;
      const { actions, onEscape, isOn } = latest.current;
      if (event.key === 'Escape') return onEscape();
      const action = isOn ? actions[event.key.toLowerCase()] : undefined;
      if (!action) return;
      event.preventDefault();
      action();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, []);
}
