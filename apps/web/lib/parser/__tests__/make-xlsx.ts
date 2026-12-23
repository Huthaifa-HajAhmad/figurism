import { strToU8, zipSync } from 'fflate';

/** The number formats of the test files. A cell uses the position in this list as its style. */
const FORMAT_IDS = { general: 0, date: 14, dayMonth: 16, dateTime: 22, time: 21, duration: 46 };
type Format = keyof typeof FORMAT_IDS;

/** Excel stores a date as the number of days since 30 December 1899, plus a format that shows it as a date. */
export type Cell = string | number | boolean | null | { serial: number; format: Format } | { formula: string; error?: string };

function cellXml(cell: Cell, address: string): string {
  if (cell === null) return '';
  if (typeof cell === 'string') return `<c r="${address}" t="inlineStr"><is><t>${cell}</t></is></c>`;
  if (typeof cell === 'number') return `<c r="${address}"><v>${cell}</v></c>`;
  if (typeof cell === 'boolean') return `<c r="${address}" t="b"><v>${Number(cell)}</v></c>`;
  if ('formula' in cell) {
    const [type, value] = cell.error ? [' t="e"', `<v>${cell.error}</v>`] : ['', '<v></v>'];
    return `<c r="${address}"${type}><f>${cell.formula}</f>${value}</c>`;
  }
  return `<c r="${address}" s="${Object.keys(FORMAT_IDS).indexOf(cell.format)}"><v>${cell.serial}</v></c>`;
}

function sheetXml(rows: Cell[][]): string {
  const body = rows.map((row, r) => {
    const cells = row.map((cell, c) => cellXml(cell, `${String.fromCharCode(65 + c)}${r + 1}`)).join('');
    return `<row r="${r + 1}">${cells}</row>`;
  });
  return `<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${body.join('')}</sheetData></worksheet>`;
}

/** Makes a small real Excel file: a ZIP archive with one XML file for each sheet. */
export function makeXlsx(sheets: Record<string, Cell[][]>, fileName = 'data.xlsx'): File {
  const names = Object.keys(sheets);
  const office = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  const packageRels = 'http://schemas.openxmlformats.org/package/2006/relationships';
  const main = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
  const files: Record<string, string> = {
    '[Content_Types].xml': '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"/>',
    '_rels/.rels': `<Relationships xmlns="${packageRels}"><Relationship Id="rId1" Type="${office}/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    'xl/workbook.xml': `<workbook xmlns="${main}" xmlns:r="${office}"><sheets>${names
      .map((name, i) => `<sheet name="${name}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`)
      .join('')}</sheets></workbook>`,
    'xl/_rels/workbook.xml.rels': `<Relationships xmlns="${packageRels}">${names
      .map((_, i) => `<Relationship Id="rId${i + 1}" Type="${office}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`)
      .join('')}<Relationship Id="rId99" Type="${office}/styles" Target="styles.xml"/></Relationships>`,
    'xl/styles.xml': `<styleSheet xmlns="${main}"><cellXfs>${Object.values(FORMAT_IDS)
      .map((id) => `<xf numFmtId="${id}" applyNumberFormat="1"/>`)
      .join('')}</cellXfs></styleSheet>`,
  };
  names.forEach((name, i) => {
    files[`xl/worksheets/sheet${i + 1}.xml`] = sheetXml(sheets[name]);
  });
  const bytes = zipSync(Object.fromEntries(Object.entries(files).map(([path, xml]) => [path, strToU8(xml)])));
  return withBytes(bytes, fileName);
}

/** The test browser (jsdom) has no File.arrayBuffer(), but real browsers do. */
export function withBytes(bytes: Uint8Array, fileName: string): File {
  const copy = new Uint8Array(bytes);
  return Object.assign(new File([copy], fileName), { arrayBuffer: async () => copy.buffer });
}
