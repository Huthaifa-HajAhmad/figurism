// @vitest-environment jsdom
import { strFromU8, unzipSync } from 'fflate';
import { expect, it } from 'vitest';
import { encodeDocx } from '../docx';
import { toHtmlTable, toTabText } from '../table-text';

const cells = (...texts: string[]) => texts.map((text) => ({ text, isSmall: false }));
const table = {
  columns: [{ name: 'Drug <1 mg', count: 12 }, { name: 'Total', count: 12 }],
  rows: [
    { label: 'Age, mean (SD)', isDetail: false, cells: cells('50.1 (3.2)', '50.1 (3.2)') },
    { label: 'Sex, n (%)', isDetail: false, cells: [] },
    { label: 'Female & "other"', isDetail: true, cells: cells('4 (33.3%)', '4 (33.3%)') },
  ],
  notes: ['SD: standard deviation.'],
};
const title = 'Table 1. Participants';

it('writes a Word file whose table repeats its header on each page', () => {
  const files = unzipSync(encodeDocx(title, table));
  const parse = (path: string) => new DOMParser().parseFromString(strFromU8(files[path]), 'application/xml');
  for (const path of Object.keys(files)) expect(parse(path).querySelector('parsererror'), path).toBeNull();
  const document = parse('word/document.xml');
  const all = (name: string, inside: Document | Element = document) => [...inside.getElementsByTagName(name)];
  const rows = all('w:tr').map((row) => all('w:tc', row).map((cell) => cell.textContent));
  expect(rows).toEqual([
    ['Characteristic', 'Drug <1 mg(N = 12)', 'Total(N = 12)'], ['Age, mean (SD)', '50.1 (3.2)', '50.1 (3.2)'],
    ['Sex, n (%)', '', ''], ['Female & "other"', '4 (33.3%)', '4 (33.3%)'],
  ]);
  expect(all('w:tblHeader')).toHaveLength(1);
  expect(all('w:cantSplit')).toHaveLength(4);
  // Word refuses a cell without a paragraph.
  expect(all('w:tc').every((cell) => all('w:p', cell).length > 0)).toBe(true);
  const width = all('w:gridCol').reduce((total, column) => total + Number(column.getAttribute('w:w')), 0);
  expect(width).toBe(Number(all('w:tblW')[0].getAttribute('w:w')));
  expect(document.documentElement.textContent).toContain('SD: standard deviation.');
});

it('turns the page for many groups, and ends with a paragraph also without notes', () => {
  const columns = Array.from({ length: 7 }, (_, i) => ({ name: `Group ${i}`, count: 9 }));
  const xml = strFromU8(unzipSync(encodeDocx(title, { columns, rows: [], notes: [] }))['word/document.xml']);
  expect(xml).toContain('w:orient="landscape"');
  expect(xml).toMatch(/<\/w:tbl><w:p>.*<\/w:p><w:sectPr>/);
});

it('writes the table as text with tabs', () => {
  expect(toTabText(title, table).split('\n')).toEqual([
    title, '', 'Characteristic\tDrug <1 mg (N = 12)\tTotal (N = 12)', 'Age, mean (SD)\t50.1 (3.2)\t50.1 (3.2)', 'Sex, n (%)\t\t',
    '  Female & "other"\t4 (33.3%)\t4 (33.3%)', '', 'SD: standard deviation.',
  ]);
});

it('writes a table for pasting, with safe text and header cells', () => {
  const page = new DOMParser().parseFromString(toHtmlTable(title, table), 'text/html');
  expect(page.querySelectorAll('th[scope="col"]')).toHaveLength(3);
  expect([...page.querySelectorAll('th[scope="row"]')].map((cell) => cell.textContent)).toEqual(['Age, mean (SD)', 'Sex, n (%)', 'Female & "other"']);
});
