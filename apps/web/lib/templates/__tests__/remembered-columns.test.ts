import { beforeEach, describe, expect, it, vi } from 'vitest';
import { rememberUserId, stopSaving } from '@/lib/storage/current-user';
import { inferColumnTypes } from '@/lib/parser/column-inference';
import { addRemembered, forgetAllColumns, forgetColumn, isRemembered, readRemembered, recallColumns, rememberColumns as learn } from '../remembered-columns';
import type { MatchableColumn } from '../column-matching';
import type { TemplateConfig } from '../schema';
import { TemplateRegistry } from '../registry';
import { suggestFigures } from '../suggest-figures';

beforeEach(() => {
  localStorage.clear();
  rememberUserId(undefined);
});

/** A finished figure in which the user chose the columns of these roles by hand, or of all roles. */
const rememberColumns = (chart: TemplateConfig, columns: MatchableColumn[], mappings: Record<string, string>, picked = Object.keys(mappings)) =>
  learn(chart, columns, mappings, picked.map((role) => ({ chart: chart.id, role, column: mappings[role] })));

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
    expect(JSON.parse(localStorage.getItem('figurism_column_names_v1')!)).toEqual({ names: [{ chart: 'box-plot', role: 'y', column: 'tv d21' }] });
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
    for (const text of ['{', '{"a":1}', '{"names":[{"chart":1}]}', '{"names":[{"chart":"box-plot","role":"y","column":""}]}']) {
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

const table = columnsOf('arm', 'BW_d0', 'TV_d21');
const chosen = { x: 'arm', y: 'TV_d21' };

it('learns only what the user chose by hand and kept', () => {
  // A suggestion chose the column.
  rememberColumns(box, table, chosen, []);
  // The user took the choice back.
  learn(box, table, chosen, [{ chart: 'box-plot', role: 'y', column: 'BW_d0' }]);
  // The choice was made in another chart.
  learn(box, table, chosen, [{ chart: 'violin-plot', role: 'y', column: 'TV_d21' }]);
  // A name cannot be drawn as a number.
  rememberColumns(box, table, { x: 'BW_d0', y: 'arm' }, ['y']);
  expect(readRemembered()).toEqual([]);
});

it('replaces every older name of a role that is in the same table', () => {
  const wide = columnsOf('arm', 'BW_d0', 'TV_d21', 'TV_d28');
  rememberColumns(box, columnsOf('arm', 'BW_d0', 'TV_d21'), { x: 'arm', y: 'TV_d21' });
  rememberColumns(box, columnsOf('arm', 'BW_d0', 'TV_d28'), { x: 'arm', y: 'TV_d28' });
  expect(readRemembered()).toHaveLength(2);
  rememberColumns(box, wide, { x: 'arm', y: 'BW_d0' });
  expect(readRemembered()).toEqual([]);
});

it('does not confuse names that differ only in a letter or sign that is not Latin', () => {
  const pcr = columnsOf('arm', 'Ct', 'ΔCt');
  rememberColumns(box, pcr, { x: 'arm', y: 'ΔCt' });
  expect(recallColumns(box, pcr, readRemembered())).toEqual({ y: 'ΔCt' });
  expect(recall('cage', 'Ct')).toEqual({});
});

it('shows the names of an account to nobody else', () => {
  rememberUserId('user-1');
  rememberColumns(box, table, chosen);
  expect(readRemembered()).toHaveLength(1);
  // The page loads again, first without an answer about the user, and then for another person.
  rememberUserId(undefined);
  expect(readRemembered()).toEqual([]);
  rememberUserId('user-2');
  expect(readRemembered()).toEqual([]);
  rememberColumns(box, columnsOf('arm', 'BW_d0', 'TV_d28'), { x: 'arm', y: 'TV_d28' });
  expect(readRemembered().map(({ column }) => column)).toEqual(['tv d28']);
});

it('does not stop signing out when the browser blocks its storage', () => {
  const blocked = vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => { throw new Error('blocked'); });
  const log = vi.spyOn(console, 'error').mockImplementation(() => {});
  expect(forgetAllColumns).not.toThrow();
  blocked.mockRestore();
  log.mockRestore();
});

it('removes the list together with its last name', () => {
  rememberColumns(box, table, chosen);
  forgetColumn(box, 'y', 'TV_d21');
  expect(localStorage.length).toBe(0);
});

describe('suggestions with remembered names', () => {
  const suggest = (headers: string[], rows: unknown[][]) => suggestFigures({ headers, rows, columns: inferColumnTypes(headers, rows) });
  const remember = (...names: [chart: string, role: string, column: string][]) =>
    localStorage.setItem('figurism_column_names_v1', JSON.stringify({ names: names.map(([chart, role, column]) => ({ chart, role, column })) }));
  const find = (figures: ReturnType<typeof suggest>, id: string) => figures.find(({ template }) => template.id === id);

  it('uses the names of each chart that compares groups', () => {
    const rows = Array.from({ length: 24 }, (_, i) => [i % 2 ? 'A' : 'B', i * 1.5 + 0.1, 90.3 - i * 1.1]);
    remember(['violin-plot', 'value', 'm2']);
    const figures = suggest(['arm', 'm1', 'm2'], rows);
    expect(find(figures, 'violin-plot')?.mappings).toEqual({ group: 'arm', value: 'm2' });
    expect(find(figures, 'violin-plot')?.reason).toContain('"m2"');
    expect(find(figures, 'box-plot')?.mappings).toEqual({ x: 'arm', y: 'm1' });
  });

  it('changes the columns of a chart and not its place among the charts for groups', () => {
    const rows = Array.from({ length: 48 }, (_, i) => [i % 2 ? 'A' : 'B', i * 1.5 + 0.1, 90.3 - i * 1.1]);
    const order = () => suggest(['arm', 'm1', 'm2'], rows).map(({ template }) => template.id);
    const usual = order();
    for (const [chart, role] of [['violin-plot', 'value'], ['box-plot', 'y'], ['bar-chart', 'y']]) {
      remember([chart, role, 'm2']);
      expect(order(), chart).toEqual(usual);
    }
  });

  it('does not lose a figure that the names of the table show without help', () => {
    const roc = Array.from({ length: 11 }, (_, i) => [i / 10, Math.sqrt(i / 10), i * 1.3]);
    remember(['roc-curve', 'score', 'm1']);
    expect(find(suggest(['fpr', 'tpr', 'm1'], roc), 'roc-curve')?.mappings).toMatchObject({ fpr: 'fpr', tpr: 'tpr' });

    const grid = ['TP53', 'EGFR', 'MYC', 'KRAS'].flatMap((gene, g) => ['s1', 's2', 's3', 's4'].map((sample, s) => [gene, sample, g % 2 ? 'low' : 'high', g * 1.3 + s + 0.2]));
    remember(['heatmap', 'row', 'level'], ['heatmap', 'col', 'sample']);
    expect(find(suggest(['gene', 'sample', 'level', 'expression'], grid), 'heatmap')?.mappings).toEqual({ row: 'gene', col: 'sample', value: 'expression' });
  });

  it('keeps the general figures beside a special one that only a remembered name shows', () => {
    const rows = Array.from({ length: 12 }, (_, i) => [i * 1.5 + 0.1, 40.3 - i * 1.1]);
    remember(['embedding-plot', 'dim1', 'weight'], ['embedding-plot', 'dim2', 'length']);
    expect(suggest(['weight', 'length'], rows).map(({ template }) => template.id)).toEqual(['embedding-plot', 'scatter-plot']);
  });

  it('uses a remembered x column of a line chart when its points fit', () => {
    const rows = ['A', 'B'].flatMap((arm) => [1, 2, 3, 4].map((n) => [arm, n * 1.5, n * 10.5, n * n + 0.3]));
    remember(['line-chart', 'x', 'dose b']);
    expect(find(suggest(['arm', 'dose_a', 'dose_b', 'signal'], rows), 'line-chart')?.mappings.x).toBe('dose_b');
  });
});
