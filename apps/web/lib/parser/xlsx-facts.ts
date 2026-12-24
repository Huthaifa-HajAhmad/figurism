import { unzipSync } from 'fflate';
import { readXml } from './xlsx-xml';

/** Facts about one sheet that the Excel reader does not report. */
export interface SheetFacts {
  isHidden: boolean;
  /** Ranges such as "A2:A4". Excel keeps the value of a merged range only in its first cell. */
  merges: string[];
  /** The numbers of the rows that Excel does not show, for example because of a filter. */
  hiddenRows: string[];
  /** The letters of the hidden columns that have cells. */
  hiddenColumns: string[];
}

/** An Excel file that this app refuses. The message says why, and what the user can do. */
export class RefusedFileError extends Error {}

/** The sheets of a file are compressed. More text than this would block the browser for a long time. */
const MOST_BYTES = 50 * 1024 * 1024;
/** The reader keeps a place for every cell up to the last one, also for empty cells. */
const MOST_CELLS = 5_000_000;

function unzipSheets(bytes: Uint8Array): Record<string, string> {
  let total = 0;
  const files = unzipSync(bytes, {
    filter: ({ name, originalSize }) => {
      const isNeeded = /^xl\/(workbook\.xml|_rels\/workbook\.xml\.rels|sharedStrings\.xml|worksheets\/[^/]*\.xml)$/i.test(name);
      if (isNeeded) total += originalSize;
      if (total > MOST_BYTES) {
        throw new RefusedFileError('This Excel file is too large for the browser. Keep only the table for the figure, or save it as .csv.');
      }
      return isNeeded && !/sharedStrings/i.test(name);
    },
  });
  return Object.fromEntries(Object.entries(files).map(([name, content]) => [name, readXml(content)]));
}

const columnNumber = (letters: string) => [...letters].reduce((number, letter) => number * 26 + letter.charCodeAt(0) - 64, 0);

/** One forgotten value far away from the table can make a small file need gigabytes of memory. */
function refuseFarCells(name: string, xml: string) {
  let [lastRow, lastColumn, lastCell] = [0, 0, ''];
  for (const [, letters, digits] of xml.matchAll(/<c [^>]*?\br="([A-Z]+)(\d+)"/g)) {
    const [row, column] = [Number(digits), columnNumber(letters)];
    if (row * column > lastRow * lastColumn) lastCell = letters + digits;
    lastRow = Math.max(lastRow, row);
    lastColumn = Math.max(lastColumn, column);
  }
  if (lastRow * lastColumn > MOST_CELLS) {
    throw new RefusedFileError(
      `The sheet "${name}" is too large. If the table is small, there is a cell far away from it (${lastCell}). Delete the empty rows and columns around the table in Excel.`
    );
  }
}

function findHiddenColumns(xml: string): string[] {
  const ranges = [...xml.matchAll(/<col ([^>]*)>/g)]
    .filter(([, attributes]) => /\bhidden="(1|true)"/.test(attributes))
    .map(([, attributes]) => ['min', 'max'].map((side) => Number(new RegExp(`\\b${side}="(\\d+)"`).exec(attributes)?.[1])));
  if (ranges.length === 0) return [];
  // People often hide all empty columns to the right of a table. Only columns with cells matter.
  const used = new Set([...xml.matchAll(/<c [^>]*?\br="([A-Z]+)\d+"[^>]*(?<!\/)>/g)].map(([, letters]) => letters));
  const isHidden = (letters: string) => ranges.some(([min, max]) => min <= columnNumber(letters) && columnNumber(letters) <= max);
  return [...used].filter(isHidden).sort((a, b) => columnNumber(a) - columnNumber(b));
}

function readFacts(xml: string): Omit<SheetFacts, 'isHidden'> {
  const rows = [...xml.matchAll(/<row ([^>]*)(?<!\/)>/g)].map(([, attributes]) => attributes);
  return {
    merges: [...xml.matchAll(/<mergeCell [^>]*?\bref="([^"]*)"/g)].map(([, range]) => range),
    hiddenRows: rows
      .filter((attributes) => /\bhidden="(1|true)"/.test(attributes))
      .map((attributes) => /\br="(\d+)"/.exec(attributes)?.[1] ?? '?'),
    hiddenColumns: findHiddenColumns(xml),
  };
}

/** Looks into the XML of an Excel file before it is read. Throws a RefusedFileError if it is too large. */
export function inspectWorkbook(bytes: Uint8Array): { uses1904: boolean; sheets: Map<string, SheetFacts> } {
  const files = unzipSheets(bytes);
  const parse = (name: string) => new DOMParser().parseFromString(files[name] ?? '<none/>', 'application/xml');
  const workbook = parse('xl/workbook.xml');
  const targets = new Map(
    [...parse('xl/_rels/workbook.xml.rels').getElementsByTagName('Relationship')].map((relation) => [
      relation.getAttribute('Id'),
      relation.getAttribute('Target')?.replace(/^(\/?xl\/)?/, 'xl/') ?? '',
    ])
  );
  const sheets = [...workbook.getElementsByTagNameNS('*', 'sheet')].map((sheet): [string, SheetFacts] => {
    const name = sheet.getAttribute('name') ?? '';
    const id = [...sheet.attributes].find((attribute) => attribute.localName === 'id')?.value ?? null;
    const xml = files[targets.get(id) ?? ''] ?? '';
    refuseFarCells(name, xml);
    return [name, { isHidden: /hidden/i.test(sheet.getAttribute('state') ?? ''), ...readFacts(xml) }];
  });
  const date1904 = workbook.getElementsByTagNameNS('*', 'workbookPr')[0]?.getAttribute('date1904');
  return { uses1904: date1904 === '1' || date1904 === 'true', sheets: new Map(sheets) };
}
