import { describe, expect, it } from 'vitest';
import { readWorkbook } from '../xlsx-parser';
import { makeXlsx, withBytes, type Cell } from './make-xlsx';

const messages = (table: { parseErrors: { message: string }[] }) => table.parseErrors.map((error) => error.message).join('\n');

describe('readWorkbook', () => {
  it('reads the first row as column names and keeps empty cells empty', async () => {
    const [table] = await readWorkbook(
      makeXlsx({ Results: [['group', 'value', 'ok'], ['Control', 0, true], ['Treated', null, false], [null, 2.5, null]] }),
    );
    expect(table.headers).toEqual(['group', 'value', 'ok']);
    expect(table.rows).toEqual([['Control', 0, true], ['Treated', null, false], [null, 2.5, null]]);
    expect(table.rowCount).toBe(3);
    expect(table.columns[1].inferredType).toBe('numerical');
    expect(table.fileName).toBe('data.xlsx');
    expect(table.sheetName).toBe('Results');
    expect(table.parseErrors).toEqual([]);
  });

  it('returns every sheet that has data, in the order of the file', async () => {
    const tables = await readWorkbook(makeXlsx({ Notes: [], First: [['a'], [1]], Second: [['b'], [2]] }));
    expect(tables.map((table) => table.sheetName)).toEqual(['First', 'Second']);
    expect(tables[1].rows).toEqual([[2]]);
  });

  it('writes dates, times and durations as text that everybody can read', async () => {
    const [table] = await readWorkbook(
      makeXlsx({
        S: [
          ['visit', 'taken', 'clock', 'incubation'],
          [
            { serial: 45292, format: 'date' },
            { serial: 45292.5, format: 'dateTime' },
            { serial: 0.25, format: 'time' },
            { serial: 1.25, format: 'duration' },
          ],
        ],
      }),
    );
    expect(table.rows).toEqual([['2024-01-01', '2024-01-01 12:00:00', '06:00:00', '30:00:00']]);
    expect(table.parseErrors).toEqual([]);
  });

  it('warns about dates between other values and does not repair them', async () => {
    const [table] = await readWorkbook(
      makeXlsx({ S: [['gene', 'fc'], ['TP53', 1], [{ serial: 45537, format: 'dayMonth' }, 2], ['BRCA1', 3]] }),
    );
    expect(table.rows[1][0]).toBe('2024-09-02');
    expect(messages(table)).toMatch(/"gene".*A3.*date/);
    expect(messages(table)).toMatch(/not changed back/);
  });

  it('warns when Excel shows only day and month, because it does that when it guesses a date', async () => {
    const [table] = await readWorkbook(
      makeXlsx({ S: [['range'], [{ serial: 45293, format: 'dayMonth' }], [{ serial: 45294, format: 'dayMonth' }]] }),
    );
    expect(messages(table)).toMatch(/"range".*A2, A3/);
  });

  it('names cells with an Excel error or without a formula result, which are read as empty', async () => {
    const rows: Cell[][] = [['x', 'ratio'], [1, { formula: '1/0', error: '#DIV/0!' }], [2, 4], [3, { formula: 'B3*2' }]];
    const [table] = await readWorkbook(makeXlsx({ S: rows }));
    expect(table.rows).toEqual([[1, null], [2, 4], [3, null]]);
    expect(messages(table)).toMatch(/: 2 \(B2, B4\).*empty/);
    // The place of a cell says too little when the file has several sheets.
    const [first] = await readWorkbook(makeXlsx({ S: rows, T: [['a'], [1]] }));
    expect(messages(first)).toMatch(/: 2 \(in all sheets together\)/);
  });

  it('gives unnamed and repeated columns their own names and says so', async () => {
    const [table] = await readWorkbook(makeXlsx({ S: [['a', null, 'a', null], [1, 2, 3, null]] }));
    expect(table.headers).toEqual(['a', 'Column_2', 'a_2']);
    expect(table.rows).toEqual([[1, 2, 3]]);
    expect(messages(table)).toMatch(/no name.*Column_2/);
    expect(messages(table)).toMatch(/more than once.*a_2/);
  });

  it('leaves out empty rows but still names cells by their place in the file', async () => {
    const [table] = await readWorkbook(
      makeXlsx({ S: [[], ['g'], [], ['x'], [{ serial: 45537, format: 'dayMonth' }]] }),
    );
    expect(table.headers).toEqual(['g']);
    expect(table.rows).toEqual([['x'], ['2024-09-02']]);
    expect(messages(table)).toMatch(/A5/);
  });

  it('warns about merged cells, because only the first cell of the range has a value', async () => {
    const rows: Cell[][] = [['group', 'value'], ['Control', 10], [null, 20], ['Treated', 40], [null, 50]];
    const [table] = await readWorkbook(makeXlsx({ S: rows }, { merges: ['A2:A3', 'A4:A5'] }));
    expect(table.rows[1]).toEqual([null, 20]);
    expect(messages(table)).toMatch(/Merged cells: A2:A3, A4:A5\./);
  });

  it('opens a visible sheet first, and says when a sheet or a row is hidden', async () => {
    const [first, second] = await readWorkbook(makeXlsx({ Old: [['a'], [1]], New: [['b'], [2]] }, { hiddenSheets: ['Old'] }));
    expect([first.sheetName, second.sheetName]).toEqual(['New', 'Old']);
    expect(messages(first)).toBe('');
    expect(messages(second)).toMatch(/sheet is hidden/);

    const [filtered] = await readWorkbook(makeXlsx({ S: [['a'], [1], [2], [3]] }, { hiddenRows: [3] }));
    expect(filtered.rowCount).toBe(3);
    expect(messages(filtered)).toMatch(/Hidden rows.*: 3\./);
  });

  it('says which columns of the table are hidden', async () => {
    const [table] = await readWorkbook(makeXlsx({ S: [['a', 'b', 'c'], [1, 2, 3]] }, { hiddenColumns: [2, 16384] }));
    expect(table.headers).toEqual(['a', 'b', 'c']);
    expect(messages(table)).toMatch(/Hidden columns.*: B, C\./);
    const [other] = await readWorkbook(makeXlsx({ S: [['a'], [1]] }, { hiddenColumns: [2, 16384] }));
    expect(messages(other)).toBe('');
  });

  it('checks files of programs that write a prefix in front of every XML name', async () => {
    const rows: Cell[][] = [['group', 'value'], ['Control', { formula: '1/0', error: '#DIV/0!' }], [null, 20]];
    const [table] = await readWorkbook(makeXlsx({ S: rows }, { hasPrefix: true, merges: ['A2:A3'], hiddenRows: [3] }));
    expect(messages(table)).toMatch(/Merged cells: A2:A3\./);
    expect(messages(table)).toMatch(/Hidden rows.*: 3\./);
    expect(messages(table)).toMatch(/B2/);
    await expect(readWorkbook(makeXlsx({ S: rows }, { hasPrefix: true, farCell: 'XFD2000' }))).rejects.toThrow(/XFD2000/);
  });

  it('reads times and durations of files that count from 1904', async () => {
    const cells: Cell[] = [{ serial: 0.5, format: 'time' }, { serial: 1.5, format: 'duration' }, { serial: 43830, format: 'date' }];
    const [table] = await readWorkbook(makeXlsx({ S: [['clock', 'incubation', 'visit'], cells] }, { uses1904: true }));
    expect(table.rows).toEqual([['12:00:00', '36:00:00', '2024-01-01']]);
  });

  it('refuses files that would fill the memory, before it reads them', async () => {
    const sheet = { S: [['a'], [1]] };
    await expect(readWorkbook(makeXlsx(sheet, { farCell: 'XFD2000' }))).rejects.toThrow(/"S".*XFD2000/);
    const { zipSync } = await import('fflate');
    const huge = zipSync({ 'xl/worksheets/sheet1.xml': new Uint8Array(60 * 1024 * 1024) });
    await expect(readWorkbook(withBytes(huge, 'huge.xlsx'))).rejects.toThrow(/too large/);
  });

  it('explains files that it cannot read', async () => {
    const oldFormat = new Uint8Array([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1, ...Array(600).fill(0)]);
    await expect(readWorkbook(withBytes(oldFormat, 'old.xlsx'))).rejects.toThrow(/old.*password/i);
    await expect(readWorkbook(withBytes(new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8]), 'x.xlsx'))).rejects.toThrow(/not a readable Excel file/i);
    await expect(readWorkbook(makeXlsx({ Empty: [] }))).rejects.toThrow(/no data/i);
  });
});

it('warns about dates without a year in formats that the user made, and in column names', async () => {
  const short = (serial: number) => ({ serial, format: 'ownDayMonth' as const });
  const full = (serial: number) => ({ serial, format: 'ownDate' as const });
  const [genes] = await readWorkbook(makeXlsx({ S: [['gene', short(45537)], [short(45537), 1], [short(45352), 2]] }));
  expect(messages(genes)).toMatch(/"gene".*A2, A3.*date/);
  expect(messages(genes)).toMatch(/column names.*B1.*date/i);
  const [visits] = await readWorkbook(makeXlsx({ S: [['visit', 'x'], [full(45537), 1], [full(45352), 2]] }));
  expect(visits.parseErrors).toEqual([]);
});

it('reports a text formula without a stored result, but not one whose result is an empty text', async () => {
  const [table] = await readWorkbook(makeXlsx({ S: [['a', 'b'], [{ formula: 'X1', isText: true }, 1], [{ formula: 'X2', isText: true, isEmptyText: true }, 2]] }));
  expect(messages(table)).toMatch(/no result: 1 \(A2\)/);
});
