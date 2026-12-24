import { unzipSync } from 'fflate';
import type { ParseError } from './types';
import { readXml } from './xlsx-xml';

/** "A3, A7 and 4 more" */
export function listCells(addresses: string[]): string {
  const shown = addresses.slice(0, 5).join(', ');
  return addresses.length > 5 ? `${shown} and ${addresses.length - 5} more` : shown;
}

/**
 * Finds cells that the reader leaves out without a word: cells with an error such as #DIV/0!,
 * and formulas without a stored result. The reader has no option for this, so the XML of the sheets is searched.
 */
function findCellsWithoutResult(sheetXml: string): string[] {
  const found: string[] = [];
  for (const [, attributes, content] of sheetXml.matchAll(/<c ([^>]*)(?<!\/)>([\s\S]*?)<\/c>/g)) {
    const isError = /\bt="e"/.test(attributes);
    // A text formula can have an empty text as its result. It then has an empty place for it.
    const isEmptyText = /\bt="str"/.test(attributes) && /<v[ >/]/.test(content);
    const hasNoResult = /<f[ >/]/.test(content) && !/<v>[^<]/.test(content) && !isEmptyText;
    if (isError || hasNoResult) found.push(/\br="([^"]*)"/.exec(attributes)?.[1] ?? '?');
  }
  return found;
}

/** One message about all cells without a result, or no message. `bytes` is the whole Excel file. */
export function checkResults(bytes: Uint8Array): ParseError[] {
  const sheetFiles = Object.values(unzipSync(bytes, { filter: ({ name }) => /^xl\/worksheets\/[^/]*\.xml$/i.test(name) }));
  const cells = sheetFiles.flatMap((file) => findCellsWithoutResult(readXml(file)));
  if (cells.length === 0) return [];
  const place = sheetFiles.length === 1 ? listCells(cells) : 'in all sheets together';
  const message = `Cells with an Excel error such as #N/A, or with a formula that has no result: ${cells.length} (${place}). They are treated as empty.`;
  return [{ row: -1, message }];
}
