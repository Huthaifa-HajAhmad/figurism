import { cleanup, render, waitFor } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { ChartRenderer } from '@/components/charts/ChartRenderer';
import { splitFigure } from '@/lib/figures/table-content';
import type { SavedFigure } from '@/lib/figures/types';
import { createPanel, createPaper, createPaperFigure, type Paper } from '@/lib/papers/paper';
import { savedChart } from '@/test/papers';
import { suggestForPaper } from '../paper-suggestions';

afterEach(cleanup);

/** Twelve animals in two arms, with a value that is different in every table. */
const table = (first = 1, names = ['Drug', 'Placebo']) => ({
  headers: ['arm', 'volume'], rows: Array.from({ length: 12 }, (_, i) => [names[i % 2], first + ((i * 7) % 12) / 2]), isPersonalDataReviewed: true,
});
const chart = (id: string, changes: Partial<SavedFigure> = {}, styles = {}) => savedChart(id, {
  templateId: 'box-plot', dataSnapshot: table(id.charCodeAt(0)), editorState: { columnMappings: { x: 'arm', y: 'volume' }, styles, annotations: [], zoom: 100 }, ...changes,
});
/** A paper with one figure for each list of charts. */
const paperOf = (...figures: string[][]) => ({
  ...createPaper('My paper', 'nature_genetics'),
  figures: figures.map((ids) => createPaperFigure({ panels: ids.map((chartId, i) => createPanel(i, { chartId })) })),
});
/** The user has saved these charts and no others. */
const suggest = (paper: Paper, charts: SavedFigure[]) => suggestForPaper(paper, charts, charts.map(splitFigure));
const titles = (paper: Paper, charts: SavedFigure[]) => suggest(paper, charts).map(({ title }) => title);
const withRows = (id: string, templateId: string, rows: Record<string, unknown>[], columnMappings: Record<string, string>, styles = {}) => chart(id, {
  templateId, dataSnapshot: { headers: Object.keys(rows[0]), rows: rows.map((row) => Object.values(row)), isPersonalDataReviewed: true }, editorState: { columnMappings, styles, annotations: [], zoom: 100 },
});
const COLORS = 'Give the same groups the same colors';
const REPEATED = 'Check if both panels are needed';

describe('groups with different colors', () => {
  it('are named with both places', () => {
    const charts = [chart('a'), chart('b', {}, { ownColors: { Drug: '#ff0000' } })];
    const [found] = suggest(paperOf(['a'], ['b']), charts);
    expect(found).toMatchObject({ title: COLORS, target: { kind: 'chart', chartId: 'b' } });
    expect(found.reason).toBe('"Drug" has one color in Figure 1, panel A and another one in Figure 2, panel A. A reader can take them for different groups.');
  });

  it('are found when another order of the names gives another color', () => {
    const charts = [chart('a'), chart('b', {}, { nameOrder: { x: ['Placebo', 'Drug'] } })];
    expect(suggest(paperOf(['a', 'b']), charts)[0].reason).toContain('"Placebo", "Drug" have one color in Figure 1, panel A and another one in Figure 1, panel B.');
  });

  it('are no problem when a shared legend or equal settings give them the same color', () => {
    const charts = [chart('a'), chart('b', {}, { nameOrder: { x: ['Placebo', 'Drug'] } })];
    const paper = paperOf(['a', 'b']);
    paper.figures[0].sharedLegend = true;
    expect(titles(paper, charts)).not.toContain(COLORS);
    expect(titles(paperOf(['a'], ['b']), [chart('a'), chart('b')])).not.toContain(COLORS);
  });

  it('with vague names count only when their columns have the same name', () => {
    const vague = (id: string, column: string) => chart(id, {
      dataSnapshot: { ...table(id.charCodeAt(0), id === 'a' ? ['yes', 'no'] : ['no', 'yes']), headers: [column, 'volume'] },
      editorState: { columnMappings: { x: column, y: 'volume' }, styles: {}, annotations: [], zoom: 100 },
    });
    expect(titles(paperOf(['a'], ['b']), [vague('a', 'smoker'), vague('b', 'treated')])).not.toContain(COLORS);
    expect(titles(paperOf(['a'], ['b']), [vague('a', 'smoker'), vague('b', 'smoker')])).toContain(COLORS);
  });

  it('are compared with the colors that the charts really draw', async () => {
    const styles = { colors: ['#111111', '#222222'], nameOrder: { x: ['Placebo', 'Drug'] } };
    const { dataSnapshot: { rows } } = chart('a');
    const data = rows.map(([arm, volume]) => ({ arm, volume }));
    const { container } = render(createElement(ChartRenderer, { templateId: 'box-plot', data, config: { mappings: { x: 'arm', y: 'volume' } }, styles }));
    await waitFor(() => expect(container.querySelectorAll('.box')).toHaveLength(2));
    expect([...container.querySelectorAll('.box rect')].map((box) => box.getAttribute('fill'))).toEqual(['#111111', '#222222']);
    // Placebo comes first, so both charts give it the first color.
    expect(titles(paperOf(['a'], ['b']), [chart('a', {}, styles), chart('b', {}, { ownColors: { Placebo: '#111111', Drug: '#222222' } })])).not.toContain(COLORS);
  });
});

describe('the colors of charts with a special order or with parts that are not drawn', () => {
  const box = (id: string, names: string[], styles = {}) => withRows(id, 'box-plot', names.flatMap((arm, i) => [1, 2, 3].map((n) => ({ arm, volume: n + i / 10 }))), { x: 'arm', y: 'volume' }, styles);
  const hasConflict = (...charts: SavedFigure[]) => titles(paperOf(...charts.map(({ id }) => [id])), charts).includes(COLORS);

  it('follow the bars, which stand together by category', () => {
    const rows = [['Day 1', 'Placebo', 5], ['Day 2', 'Drug', 12], ['Day 1', 'Control', 7]].map(([day, arm, volume]) => ({ day, arm, volume }));
    const bars = withRows('a', 'bar-chart', rows, { x: 'day', group: 'arm', y: 'volume' });
    expect(hasConflict(bars, box('b', ['Placebo', 'Control', 'Drug']))).toBe(false);
    expect(hasConflict(bars, box('b', ['Placebo', 'Drug', 'Control']))).toBe(true);
  });

  it('count a group without values in a radar chart, which keeps its color', () => {
    const rows = ['Empty', 'Drug', 'Placebo'].flatMap((series, s) => ['M1', 'M2', 'M3'].map((axis, i) => ({ series, axis, value: s === 0 ? '' : s + i })));
    const radar = withRows('a', 'radar-comparison', rows, { series: 'series', axis: 'axis', value: 'value' });
    expect(hasConflict(radar, box('b', ['Drug', 'Placebo']))).toBe(true);
    expect(hasConflict(radar, box('b', ['Other arm', 'Drug', 'Placebo']))).toBe(false);
  });

  it('leave out a kind of change whose gene is not drawn', () => {
    const rows = [['TP53', 'Missense', 3], ['BRCA1', 'Nonsense', 2], ['EGFR', 'Splice', 1]].flatMap(([gene, change, count]) => Array.from({ length: Number(count) }, (_, i) => ({ sample: `S${i}`, gene, change })));
    const changes = withRows('a', 'oncoprint', rows, { sample: 'sample', gene: 'gene', change: 'change' }, { maxGenes: 2 });
    expect(hasConflict(changes, box('b', ['Splice', 'Something']))).toBe(false);
    expect(hasConflict(changes, box('b', ['Something', 'Missense']))).toBe(true);
  });

  it('leave out a ROC curve with percentages, which draws only a message', () => {
    const roc = (scale: number) => withRows('a', 'roc-curve', ['ModelA', 'ModelB'].flatMap((model) => [0, 0.1, 1].map((v) => ({ model, fpr: v * scale, tpr: Math.sqrt(v) * scale }))), { fpr: 'fpr', tpr: 'tpr', group: 'model' });
    expect(hasConflict(roc(1), box('b', ['ModelB', 'ModelA']))).toBe(true);
    expect(hasConflict(roc(100), box('b', ['ModelB', 'ModelA']))).toBe(false);
  });

  it.each([['Medium', 'High'], ['1.5', '0.5']])('do not connect "%s" and "%s" of different columns', (a, b) => {
    const vague = (id: string, column: string, names: string[]) => withRows(id, 'box-plot', names.flatMap((name) => [1, 2, 3].map((volume) => ({ [column]: name, volume }))), { x: column, y: 'volume' });
    expect(hasConflict(vague('a', 'expression', [a, b]), vague('b', 'risk', [b, a]))).toBe(false);
  });
});

it('names the letter of the only filled panel, when the figure has several places', () => {
  const paper = paperOf([], []);
  paper.figures = ['a', 'b'].map((chartId) => createPaperFigure({ layoutGrid: '1x2', panels: [createPanel(1, { chartId })] }));
  const [found] = suggest(paper, [chart('a'), chart('b', {}, { ownColors: { Drug: '#ff0000' } })]);
  expect(found.reason).toContain('in Figure 1, panel B and another one in Figure 2, panel B');
});

describe('panels with the same data', () => {
  it('are not the same when two columns have changed places in one kind of chart', () => {
    const rows = ['A', 'B', 'C'].flatMap((cohort, c) => ['T cell', 'B cell'].map((cell, t) => ({ cohort, cell, count: 5 + c * 3 + t * 7 })));
    const parts = (id: string, category: string, segment: string) => withRows(id, 'composition-breakdown', rows, { category, segment, value: 'count' });
    expect(titles(paperOf(['a', 'b']), [parts('a', 'cohort', 'cell'), parts('b', 'cell', 'cohort')])).not.toContain(REPEATED);
  });

  it('are not the same for two drawings of a family with the same names', () => {
    const family = (id: string, kind: string) => {
      const saved = withRows(id, 'pedigree-tree', [{ individualId: '1', sex: 'M' }, { individualId: '2', sex: 'F' }], { individualId: 'individualId', sex: 'sex' });
      return { ...saved, dataSnapshot: { ...saved.dataSnapshot, canvasData: { nodes: [], edges: [{ id: 'e', kind }] } as never } };
    };
    expect(titles(paperOf(['a', 'b']), [family('a', 'couple'), family('b', 'consanguinity')])).not.toContain(REPEATED);
    expect(titles(paperOf(['a', 'b']), [family('a', 'couple'), family('b', 'couple')])).toContain(REPEATED);
  });

  it('are found for the same chart, and for the same columns in another kind of chart', () => {
    expect(suggest(paperOf(['a'], ['a']), [chart('a')])[0]).toMatchObject({ title: REPEATED, reason: 'Figure 1, panel A and Figure 2, panel A show the same chart. A reader can take them for two results.' });
    const violin = chart('b', { templateId: 'violin-plot', dataSnapshot: table(97), editorState: { columnMappings: { group: 'arm', value: 'volume' }, styles: {}, annotations: [], zoom: 100 } });
    const found = suggest(paperOf(['a', 'b']), [chart('a', { dataSnapshot: table(97) }), violin]);
    expect(found[0].reason).toBe('Figure 1, panel A and Figure 1, panel B show "arm", "volume" of the same table. A reader can take them for two results.');
  });

  it('are not the same when one value differs, or when they show other columns', () => {
    const changed = table(97);
    changed.rows[5] = ['Placebo', 99];
    expect(titles(paperOf(['a', 'b']), [chart('a', { dataSnapshot: table(97) }), chart('b', { dataSnapshot: changed })])).not.toContain(REPEATED);
  });
});

describe('a second figure from a table', () => {
  it('is not suggested when it only shows the same columns again', () => {
    expect(suggest(paperOf(['a']), [chart('a')])).toEqual([]);
    expect(suggest(paperOf(['a'], ['b']), [chart('a'), chart('b')])).toEqual([]);
  });

  const genes = { headers: ['gene', 'log2fc', 'padj'], rows: Array.from({ length: 20 }, (_, i) => [`G${i}`, (i - 10) / 3, (i + 1) / 40]), isPersonalDataReviewed: true };
  const scatter = savedChart('a', { dataSnapshot: genes, editorState: { columnMappings: { x: 'log2fc', y: 'padj' }, styles: {}, annotations: [], zoom: 100 } });

  it('is suggested with the reason from the table', () => {
    const [found] = suggest(paperOf(['a']), [scatter]);
    expect(found).toMatchObject({ title: 'Add a second figure: Volcano Plot', target: { kind: 'new chart', chart: { id: 'a' } } });
    expect(found.reason).toMatch(/^The table of Figure 1, panel A can also show this\. "log2fc" holds the change/);
  });

  it('reads a table only once', () => {
    const first = suggest(paperOf(['a']), [scatter]);
    const second = suggest(paperOf(['a']), [scatter]);
    const found = [first, second].map(([{ target }]) => target.kind === 'new chart' && target.suggestion);
    expect(found[0]).toBe(found[1]);
  });

  it('is not suggested when the user has it already, also outside of the paper', () => {
    const volcano = savedChart('z', { templateId: 'volcano-plot', dataSnapshot: genes });
    expect(suggest(paperOf(['a']), [scatter, volcano])).toEqual([]);
  });
});

it('says nothing about examples and about charts that could not be loaded', () => {
  const paper = paperOf(['lost']);
  paper.figures.push(createPaperFigure({ panels: ['box-plot', 'box-plot'].map((exampleId, i) => createPanel(i, { exampleId })) }));
  expect(suggest(paper, [])).toEqual([]);
  expect(suggest(paperOf(['a'], ['a']), [chart('a', { dataSnapshot: { ...table(), isExample: true } })])).toEqual([]);
});
