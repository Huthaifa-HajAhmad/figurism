/** Turns table rows into objects, which is the shape the charts read: { gene: 'TP53', pvalue: 0.01 }. */
export function rowsToRecords(headers: string[], rows: unknown[][]): Record<string, unknown>[] {
  return rows.map((row) => Object.fromEntries(headers.map((header, index) => [header, row[index]])));
}

/** The reverse of rowsToRecords. Records may have different keys, so all of them are collected first. */
export function recordsToRows(records: Record<string, unknown>[]): { headers: string[]; rows: unknown[][] } {
  const headers = [...new Set(records.flatMap(Object.keys))];
  return { headers, rows: records.map((record) => headers.map((header) => record[header])) };
}
