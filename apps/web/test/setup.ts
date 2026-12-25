// jsdom has no IndexedDB, the large storage of a browser. This one lives in memory, as long as one test file.
import 'fake-indexeddb/auto';
import { configure } from '@testing-library/react';
import { vi } from 'vitest';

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

// Tests wait at most 1 second for a change on the page, unless this is set. That is too short when the whole suite runs.
configure({ asyncUtilTimeout: 5000 });
