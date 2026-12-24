import { strToU8, zipSync } from 'fflate';

/** The number formats of the test files. A cell uses the position in this list as its style. */
const FORMAT_IDS = { general: 0, date: 14, dayMonth: 16, dateTime: 22, time: 21, duration: 46, ownDayMonth: 164, ownDate: 165 };
type Format = keyof typeof FORMAT_IDS;

/** Excel stores a date as the number of days since 30 December 1899, plus a format that shows it as a date. */
export type Cell = string | number | boolean | null | { serial: number; format: Format } | { formula: string; error?: string; isText?: boolean; isEmptyText?: boolean };

function cellXml(cell: Cell, address: string): string {
  if (cell === null) return '';
  if (typeof cell === 'string') return `<c r="${address}" t="inlineStr"><is><t>${cell}</t></is></c>`;
  if (typeof cell === 'number') return `<c r="${address}"><v>${cell}</v></c>`;
  if (typeof cell === 'boolean') return `<c r="${address}" t="b"><v>${Number(cell)}</v></c>`;
  if ('formula' in cell && cell.isText) return `<c r="${address}" t="str"><f>${cell.formula}</f>${cell.isEmptyText ? '<v></v>' : ''}</c>`;
  if ('formula' in cell) {
    const [type, value] = cell.error ? [' t="e"', `<v>${cell.error}</v>`] : ['', '<v></v>'];
    return `<c r="${address}"${type}><f>${cell.formula}</f>${value}</c>`;
  }
  return `<c r="${address}" s="${Object.keys(FORMAT_IDS).indexOf(cell.format)}"><v>${cell.serial}</v></c>`;
}

/** Things that a real Excel file can contain next to its cells. The names of sheets come from the first argument of makeXlsx. */
export interface Extras {
  hiddenSheets?: string[];
  /** Merged ranges, hidden rows and hidden columns are put into every sheet. */
  merges?: string[];
  hiddenRows?: number[];
  /** A range of column numbers, for example [2, 16384]. */
  hiddenColumns?: [number, number];
  /** Some programs write "<x:row>" instead of "<row>". */
  hasPrefix?: boolean;
  /** The address of one more cell, for example "XFD2000". */
  farCell?: string;
  uses1904?: boolean;
}

function sheetXml(rows: Cell[][], { merges = [], hiddenRows = [], hiddenColumns, hasPrefix, farCell }: Extras): string {
  const body = rows.map((row, r) => {
    const cells = row.map((cell, c) => cellXml(cell, `${String.fromCharCode(65 + c)}${r + 1}`)).join('');
    return `<row r="${r + 1}"${hiddenRows.includes(r + 1) ? ' hidden="1"' : ''}>${cells}</row>`;
  });
  if (farCell) body.push(`<row r="${farCell.replace(/\D/g, '')}">${cellXml(1, farCell)}</row>`);
  const merged = merges.length > 0 ? `<mergeCells>${merges.map((range) => `<mergeCell ref="${range}"/>`).join('')}</mergeCells>` : '';
  const cols = hiddenColumns ? `<cols><col min="${hiddenColumns[0]}" max="${hiddenColumns[1]}" width="0" hidden="1"/></cols>` : '';
  const xml = `<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">${cols}<sheetData>${body.join('')}</sheetData>${merged}</worksheet>`;
  return hasPrefix ? xml.replace(/<(\/?)(?=\w)/g, '<$1x:').replace('xmlns=', 'xmlns:x=') : xml;
}

/** Makes a small real Excel file: a ZIP archive with one XML file for each sheet. */
export function makeXlsx(sheets: Record<string, Cell[][]>, extras: Extras = {}): File {
  const names = Object.keys(sheets);
  const office = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  const packageRels = 'http://schemas.openxmlformats.org/package/2006/relationships';
  const main = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
  const files: Record<string, string> = {
    '[Content_Types].xml': '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"/>',
    '_rels/.rels': `<Relationships xmlns="${packageRels}"><Relationship Id="rId1" Type="${office}/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    'xl/workbook.xml': `<workbook xmlns="${main}" xmlns:r="${office}">${extras.uses1904 ? '<workbookPr date1904="1"/>' : ''}<sheets>${names
      .map((name, i) => `<sheet name="${name}" sheetId="${i + 1}"${extras.hiddenSheets?.includes(name) ? ' state="hidden"' : ''} r:id="rId${i + 1}"/>`)
      .join('')}</sheets></workbook>`,
    'xl/_rels/workbook.xml.rels': `<Relationships xmlns="${packageRels}">${names
      .map((_, i) => `<Relationship Id="rId${i + 1}" Type="${office}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`)
      .join('')}<Relationship Id="rId99" Type="${office}/styles" Target="styles.xml"/></Relationships>`,
    'xl/styles.xml': `<styleSheet xmlns="${main}"><numFmts><numFmt numFmtId="164" formatCode="d\\-mmm"/><numFmt numFmtId="165" formatCode="d\\-mmm\\-yyyy"/></numFmts><cellXfs>${Object.values(FORMAT_IDS)
      .map((id) => `<xf numFmtId="${id}" applyNumberFormat="1"/>`)
      .join('')}</cellXfs></styleSheet>`,
  };
  names.forEach((name, i) => {
    files[`xl/worksheets/sheet${i + 1}.xml`] = sheetXml(sheets[name], extras);
  });
  const bytes = zipSync(Object.fromEntries(Object.entries(files).map(([path, xml]) => [path, strToU8(xml)])));
  return withBytes(bytes, 'data.xlsx');
}

/** The test browser (jsdom) has no File.arrayBuffer(), but real browsers do. */
export function withBytes(bytes: Uint8Array, fileName: string): File {
  const copy = new Uint8Array(bytes);
  return Object.assign(new File([copy], fileName), { arrayBuffer: async () => copy.buffer });
}
