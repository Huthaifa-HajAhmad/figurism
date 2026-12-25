/** The CSV reader turns some dates into Date objects, so they are written back as text here. */
export function cellToText(value: unknown): string {
  if (value === null || value === undefined) return '';
  return value instanceof Date ? value.toISOString() : String(value).trim();
}
