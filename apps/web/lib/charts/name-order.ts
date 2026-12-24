/**
 * Puts groups in the order of the user. Names that the order does not know follow in the order of the data.
 * Rows without a name come last, so that they do not take the first colour from a named group.
 */
export function orderNames<T>(items: T[], order: string[] | undefined, nameOf: (item: T) => string = String): T[] {
  const places = new Map(order?.map((name, index) => [name, index]));
  const placeOf = (item: T) => (nameOf(item) === '' ? places.size + 1 : places.get(nameOf(item)) ?? places.size);
  return [...items].sort((a, b) => placeOf(a) - placeOf(b));
}

/** The entry of a name from the data. Every object also has built-in entries such as "constructor", which are not from the user. */
export const entryOf = <T>(entries: Record<string, T> | undefined, name: string): T | undefined =>
  entries && Object.hasOwn(entries, name) ? entries[name] : undefined;
