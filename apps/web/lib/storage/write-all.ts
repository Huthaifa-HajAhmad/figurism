/**
 * Runs steps that write into localStorage. When one of them fails, each key gets back what it had.
 * "write" must change each key once at most, in this order. Going back then passes the same states, and all of them had enough space.
 */
export function writeAllOrNothing(keys: string[], write: () => boolean): boolean {
  const before = keys.map((key) => [key, localStorage.getItem(key)] as const);
  if (write()) return true;
  for (const [key, text] of before.reverse()) {
    if (text === null) localStorage.removeItem(key);
    else if (text !== localStorage.getItem(key)) localStorage.setItem(key, text);
  }
  return false;
}
