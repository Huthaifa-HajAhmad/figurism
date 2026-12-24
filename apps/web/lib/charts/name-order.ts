/** Puts groups in the order of the user. Names that the order does not know follow in the order of the data. */
export function orderNames<T>(items: T[], order: string[] | undefined, nameOf: (item: T) => string = String): T[] {
  if (!order?.length) return items;
  const places = new Map(order.map((name, index) => [name, index]));
  const placeOf = (item: T) => places.get(nameOf(item)) ?? order.length;
  return [...items].sort((a, b) => placeOf(a) - placeOf(b));
}
