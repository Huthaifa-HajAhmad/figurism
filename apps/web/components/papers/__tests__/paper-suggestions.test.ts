import { cleanup, render, waitFor } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { ChartRenderer } from '@/components/charts/ChartRenderer';
import type { SavedFigure } from '@/lib/figures/types';
import { createPanel, createPaper, createPaperFigure } from '@/lib/papers/paper';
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
const titles = (...args: Parameters<typeof suggestForPaper>) => suggestForPaper(...args).map(({ title }) => title);
const COLORS = 'Give the same groups the same colors';
const REPEATED = 'Check if both panels are needed';

describe('groups with different colors', () => {
  it('are named with both places', () => {
    const charts = [chart('a'), chart('b', {}, { ownColors: { Drug: '#ff0000' } })];
    const [found] = suggestForPaper(paperOf(['a'], ['b']), charts);
    expect(found).toMatchObject({ title: COLORS, target: { kind: 'chart', chartId: 'b' } });
    expect(found.reason).toBe('"Drug" has one color in Figure 1 and another one in Figure 2. A reader can take them for different groups.');
  });

  it('are found when another order of the names gives another color', () => {
    const charts = [chart('a'), chart('b', {}, { nameOrder: { x: ['Placebo', 'Drug'] } })];
    expect(suggestForPaper(paperOf(['a', 'b']), charts)[0].reason).toContain('"Placebo", "Drug" have one color in Figure 1, panel A and another one in Figure 1, panel B.');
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

describe('panels with the same data', () => {
  it('are found for the same chart, and for the same columns in another kind of chart', () => {
    expect(suggestForPaper(paperOf(['a'], ['a']), [chart('a')])[0]).toMatchObject({ title: REPEATED, reason: 'Figure 1 and Figure 2 show the same chart. A reader can take them for two results.' });
    const violin = chart('b', { templateId: 'violin-plot', dataSnapshot: table(97), editorState: { columnMappings: { group: 'arm', value: 'volume' }, styles: {}, annotations: [], zoom: 100 } });
    const found = suggestForPaper(paperOf(['a', 'b']), [chart('a', { dataSnapshot: table(97) }), violin]);
    expect(found[0].reason).toBe('Figure 1, panel A and Figure 1, panel B show "arm", "volume" of the same table. A reader can take them for two results.');
  });

  it('are not the same when one value differs, or when they show other columns', () => {
    const changed = table(97);
    changed.rows[5] = ['Placebo', 99];
    expect(titles(paperOf(['a', 'b']), [chart('a', { dataSnapshot: table(97) }), chart('b', { dataSnapshot: changed })])).not.toContain(REPEATED);
  });
});

describe('a second figure from a table', () => {
  const genes = { headers: ['gene', 'log2fc', 'padj'], rows: Array.from({ length: 20 }, (_, i) => [`G${i}`, (i - 10) / 3, (i + 1) / 40]), isPersonalDataReviewed: true };
  const scatter = savedChart('a', { dataSnapshot: genes, editorState: { columnMappings: { x: 'log2fc', y: 'padj' }, styles: {}, annotations: [], zoom: 100 } });

  it('is suggested with the reason from the table', () => {
    const [found] = suggestForPaper(paperOf(['a']), [scatter]);
    expect(found).toMatchObject({ title: 'Add a second figure: Volcano Plot', target: { kind: 'new chart', chart: { id: 'a' } } });
    expect(found.reason).toMatch(/^The table of Figure 1 can also show this\. "log2fc" holds the change/);
  });

  it('is not suggested when the user has it already, also outside of the paper', () => {
    const volcano = savedChart('z', { templateId: 'volcano-plot', dataSnapshot: genes });
    expect(suggestForPaper(paperOf(['a']), [scatter, volcano])).toEqual([]);
  });
});

it('says nothing about examples and about charts that could not be loaded', () => {
  const paper = paperOf(['lost']);
  paper.figures.push(createPaperFigure({ panels: ['box-plot', 'box-plot'].map((exampleId, i) => createPanel(i, { exampleId })) }));
  expect(suggestForPaper(paper, [])).toEqual([]);
  expect(suggestForPaper(paperOf(['a'], ['a']), [chart('a', { dataSnapshot: { ...table(), isExample: true } })])).toEqual([]);
});
