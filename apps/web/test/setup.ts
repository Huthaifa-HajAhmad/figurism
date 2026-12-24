import { configure } from '@testing-library/react';

/**
 * jsdom, the browser imitation of the tests, knows the dialog element but not its methods.
 * The keyboard behaviour that a real browser adds (Escape, Tab stays inside) cannot be tested here.
 * Tests of the server run without jsdom and have no dialog element.
 */
if (typeof HTMLDialogElement !== 'undefined') {
  HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
    this.open = true;
  };
  HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
    this.open = false;
  };
}

// Tests wait at most 1 second for a change on the page, unless this is set. That is too short when the whole suite runs.
configure({ asyncUtilTimeout: 5000 });
