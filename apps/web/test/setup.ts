// jsdom has no IndexedDB, the large storage of a browser. This one lives in memory, as long as one test file.
import 'fake-indexeddb/auto';
import { configure } from '@testing-library/react';
import { afterAll, vi } from 'vitest';

/**
 * jsdom, the browser imitation of the tests, has no layout, so nothing in it ever changes its size.
 * It knows the dialog element but not its methods.
 * The keyboard behaviour that a real browser adds (Escape, Tab stays inside) cannot be tested here.
 * Tests of the server run without jsdom and have no dialog element.
 */
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
};

if (typeof HTMLDialogElement !== 'undefined') {
  HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
    this.open = true;
  };
  HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
    this.open = false;
  };
}

/** Pages ask Next.js for the router. In a test no Next.js runs, so moving to another page does nothing. */
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: () => {} }) }));

// A test goes on as soon as the page has changed. This limit only stops a test whose page never changes.
// It is long, because a busy computer can need many seconds for one change.
configure({ asyncUtilTimeout: 20000 });

/**
 * The editor stores a draft in the background, also when it closes at the end of a test. Wait for that before the test file ends,
 * because the storage of the imitated browser is gone afterwards. The import is here and not at the top, so that tests can still replace the module.
 */
afterAll(async () => {
  const { inTableOrder } = await import('@/lib/figures/table-lock');
  await inTableOrder(async () => {});
});
