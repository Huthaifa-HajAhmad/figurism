import { flushSync } from 'react-dom';

/**
 * Runs a change of the page. Everything with a `view-transition-name` then moves from its old place to its new one.
 * Browsers without this feature, and people who asked their system for less movement, get the change at once.
 */
export function smoothly(change: () => void) {
  if (!document.startViewTransition || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return change();
  // The browser takes a picture right after this function, so React must finish the change inside it.
  const { ready } = document.startViewTransition(() => flushSync(change));
  // The browser rejects `ready` when a newer change replaces this one. That is expected.
  ready.catch(() => {});
}
