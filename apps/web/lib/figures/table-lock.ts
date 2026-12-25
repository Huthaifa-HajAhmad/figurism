let last: Promise<unknown> = Promise.resolve();

/**
 * Runs one task after the other, also those of other tabs. Storing a table with its chart and removing unused tables must not mix:
 * a table could be removed just before the chart that needs it is written.
 */
export async function inTableOrder(task: () => Promise<void>): Promise<void> {
  // The browser has this only on safe addresses (https or localhost). Without it, the order holds within this tab.
  if (typeof navigator !== 'undefined' && navigator.locks) return await navigator.locks.request('figurism-tables', task);
  const next = last.then(task);
  last = next.catch(() => {});
  return next;
}
