'use client';

import React, { useSyncExternalStore } from 'react';

const neverChanges = () => () => {};

/**
 * Shows its content only in the browser. The server builds the page once for all addresses and shows "fallback" in it,
 * because only the browser knows which figure the address names.
 */
export function InBrowser({ fallback, children }: { fallback: React.ReactNode; children: React.ReactNode }) {
  return useSyncExternalStore(neverChanges, () => true, () => false) ? children : fallback;
}
