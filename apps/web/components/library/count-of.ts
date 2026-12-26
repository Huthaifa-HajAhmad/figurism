/** For example "1 chart" or "2 charts". */
export const countOf = (items: unknown[], one: string) => `${items.length} ${one}${items.length === 1 ? '' : 's'}`;
