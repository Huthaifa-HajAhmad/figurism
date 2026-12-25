import { beforeEach, describe, expect, it } from 'vitest';
import { rememberUserId, stopSaving } from '@/lib/storage/current-user';
import { inferColumnTypes } from '@/lib/parser/column-inference';
import { addRemembered, forgetAllColumns, forgetColumn, isRemembered, readRemembered, recallColumns, rememberColumns } from '../remembered-columns';
import { TemplateRegistry } from '../registry';
import { suggestFigures } from '../suggest-figures';

beforeEach(() => localStorage.clear());

const template = (id: string) => TemplateRegistry.getById(id)!;
const box = template('box-plot');
/** Four rows with a name in the first column and numbers in the others. */
const columnsOf = (...headers: string[]) => inferColumnTypes(headers, [1, 2, 3, 4].map((n) => headers.map((_, i) => (i === 0 ? `group ${n % 2}` : n * 1.5 + i))));
const recall = (...headers: string[]) => recallColumns(box, columnsOf(...headers), readRemembered());

describe('remembering a column', () => {
  it('finds it in the next table, also when its name is written in another way', () => {
    rememberColumns(box, columnsOf('arm', 'BW_d0', 'TV_d21'), { x: 'arm', y: 'TV_d21' });
    expect(recall('cage', 'BW_d0', 'tv d21')).toEqual({ y: 'tv d21' });
    expect(recall('cage', 'BW_d0')).toEqual({});
    // Another number is another column.
    expect(recall('cage', 'TV_d28')).toEqual({});
  });

  it('stores the name and the role, and no value of the table', () => {
    rememberColumns(box, columnsOf('arm', 'BW_d0', 'TV_d21'), { x: 'arm', y: 'TV_d21' });
    expect(JSON.parse(localStorage.getItem('figurism_column_names_v1')!)).toEqual([{ chart: 'box-plot', role: 'y', column: 'tv d21' }]);
  });

  it('stores nothing that the app finds by itself', () => {
    rememberColumns(box, columnsOf('group', 'value'), { x: 'group', y: 'value' });
    expect(localStorage.length).toBe(0);
  });

  it('prefers the newest choice, and forgets one that the user did not keep', () => {
    const table = columnsOf('arm', 'BW_d0', 'TV_d21', 'TV_d28');
    rememberColumns(box, table, { x: 'arm', y: 'TV_d21' });
    rememberColumns(box, table, { x: 'arm', y: 'TV_d28' });
    expect(recallColumns(box, table, readRemembered())).toEqual({ y: 'TV_d28' });
    // The first number column is what the app suggests without help.
    rememberColumns(box, table, { x: 'arm', y: 'BW_d0' });
    expect(readRemembered()).toEqual([]);
  });

  it('uses a name only for the same chart and the right type of values', () => {
    rememberColumns(box, columnsOf('arm', 'BW_d0', 'TV_d21'), { x: 'arm', y: 'TV_d21' });
    expect(recallColumns(template('heatmap'), columnsOf('arm', 'TV_d21'), readRemembered())).toEqual({});
    expect(recall('TV_d21', 'BW_d0')).toEqual({});
  });

  it('can be taken back', () => {
    rememberColumns(box, columnsOf('arm', 'BW_d0', 'TV_d21'), { x: 'arm', y: 'TV_d21' });
    expect(isRemembered(readRemembered(), box, 'y', 'TV_d21')).toBe(true);
    forgetColumn(box, 'y', 'TV_d21');
    expect(readRemembered()).toEqual([]);
    rememberColumns(box, columnsOf('arm', 'BW_d0', 'TV_d21'), { x: 'arm', y: 'TV_d21' });
    forgetAllColumns();
    expect(readRemembered()).toEqual([]);
  });

  it('reads a broken list as an empty one', () => {
    for (const text of ['{', '{"a":1}', '[{"chart":1}]']) {
      localStorage.setItem('figurism_column_names_v1', text);
      expect(readRemembered()).toEqual([]);
    }
  });
});

it('never replaces a choice of the user', () => {
  const remembered = [{ chart: 'box-plot', role: 'y', column: 'tv d21' }];
  const columns = columnsOf('arm', 'BW_d0', 'TV_d21');
  expect(addRemembered(box, columns, { y: 'BW_d0' }, remembered)).toEqual({ y: 'BW_d0' });
  expect(addRemembered(box, columns, { x: 'arm' }, remembered)).toEqual({ x: 'arm', y: 'TV_d21' });
});

it('keeps to one kind of table when a chart accepts two', () => {
  const remembered = [{ chart: 'roc-curve', role: 'score', column: 'm1' }, { chart: 'roc-curve', role: 'fpr', column: 'm2' }];
  const columns = inferColumnTypes(['m1', 'm2'], [[0.1, 0.2], [0.3, 0.4]]);
  expect(recallColumns(template('roc-curve'), columns, remembered)).toEqual({ score: 'm1' });
});

it('helps to recognize a figure whose column has an unusual name', () => {
  const headers = ['gene', 'effect_strength_ab', 'padj'];
  const rows = Array.from({ length: 12 }, (_, i) => [`G${i}`, i - 6, (i + 1) / 20]);
  const table = () => ({ headers, rows, columns: inferColumnTypes(headers, rows) });
  const ids = () => suggestFigures(table()).map((figure) => figure.template.id);
  expect(ids()).not.toContain('volcano-plot');
  rememberColumns(template('volcano-plot'), table().columns, { x: 'effect_strength_ab', y: 'padj', label: 'gene' });
  expect(ids()[0]).toBe('volcano-plot');
  expect(suggestFigures(table())[0].mappings).toMatchObject({ x: 'effect_strength_ab', y: 'padj' });
});

it('gives a new answer for the same table after the list changed', () => {
  const headers = ['gene', 'effect_strength_ab', 'padj'];
  const rows = Array.from({ length: 12 }, (_, i) => [`G${i}`, i - 6, (i + 1) / 20]);
  const table = { headers, rows, columns: inferColumnTypes(headers, rows) };
  suggestFigures(table);
  rememberColumns(template('volcano-plot'), table.columns, { x: 'effect_strength_ab', y: 'padj', label: 'gene' });
  expect(suggestFigures(table)[0].template.id).toBe('volcano-plot');
});

it('stores nothing any more after signing out, also in a tab that is still open', () => {
  rememberUserId('user-1');
  stopSaving();
  rememberColumns(box, columnsOf('arm', 'BW_d0', 'TV_d21'), { x: 'arm', y: 'TV_d21' });
  expect(localStorage.getItem('figurism_column_names_v1')).toBeNull();
  rememberUserId(undefined);
});
