import { act } from '@testing-library/react';
import { useSyncExternalStore } from 'react';

/**
 * Stands in for the router of Next.js. As in the real one, "usePathname" also follows an address that a page writes
 * itself with "pushState" or "replaceState", and not only a click on a link.
 */
const readers = new Set<() => void>();
const tellReaders = () => readers.forEach((read) => read());

for (const method of ['pushState', 'replaceState'] as const) {
  const write = window.history[method].bind(window.history);
  window.history[method] = (...args) => { write(...args); tellReaders(); };
}

const useAddress = (read: () => string) => useSyncExternalStore((reader) => {
  readers.add(reader);
  return () => readers.delete(reader);
}, read, () => '');

/** Like a click on a link inside of the app. */
export const goTo = (address: string) => act(async () => { window.history.pushState(null, '', address); });

export const navigation = {
  usePathname: () => useAddress(() => window.location.pathname),
  useSearchParams: () => new URLSearchParams(useAddress(() => window.location.search)),
  useRouter: () => ({ push: goTo }),
};
