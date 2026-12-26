const PREFIX = 'figurism-open:';

/**
 * Tells the other tabs that this page shows a paper or a chart. Returns a function that ends it.
 * It uses the locks of the browser, because a lock also ends by itself when the tab closes or crashes. Many tabs can share one.
 */
export function markAsOpen(id: string): () => void {
  let close = () => {};
  const isClosed = new Promise<void>((resolve) => { close = resolve; });
  // The browser has locks only on safe addresses (https or localhost).
  navigator.locks?.request(PREFIX + id, { mode: 'shared' }, () => isClosed).catch((err) => console.warn('Other tabs do not know what is open here:', err));
  return close;
}

/** The ids of the papers and charts that are open in any tab. */
export async function listOpenWork(): Promise<Set<string>> {
  const locks = await navigator.locks?.query();
  return new Set((locks?.held ?? []).flatMap(({ name }) => (name?.startsWith(PREFIX) ? name.slice(PREFIX.length) : [])));
}
