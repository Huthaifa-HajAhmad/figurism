import { expect, it } from 'vitest';
import type { CompositePanelSlot, EditorStyles } from '@/lib/figures/types';
import { findUnexplainedMarks } from '../mark-explanations';

const drawing = (...classes: string[]) => {
  const svg = document.createElement('div');
  svg.innerHTML = classes.map((name) => `<i class="${name}"></i>`).join('');
  return svg;
};
const panel = (templateId: string, styles: EditorStyles = {}, y = 'padj', values = [0.01, 0.2]): CompositePanelSlot => ({
  id: 'p', slotIndex: 0, letter: 'A', templateId, data: values.map((value) => ({ log2fc: 1, [y]: value })), columnMappings: { y }, styles,
});
const sentences = (...args: Parameters<typeof findUnexplainedMarks>) => findUnexplainedMarks(...args).map(({ sentence }) => sentence);

it('names the limits that a volcano plot really draws', () => {
  const lines = drawing('threshold');
  expect(sentences(lines, panel('volcano-plot'), 'Genes.')).toEqual([
    'Dashed lines: log2 fold changes of −1 and 1, and padj = 0.05. Colored points lie beyond both limits.',
  ]);
  expect(sentences(lines, panel('volcano-plot', { thresholdX: 2, thresholdY: 3 }), '')[0]).toContain('−2 and 2, and padj = 0.001');
  // This column already holds -log10 values, so 0.05 stands nowhere in the data.
  expect(sentences(lines, panel('volcano-plot', {}, 'neg_log10_p'), '')[0]).toContain('and 1.3 on the vertical axis');
  // The same is true for a column with another name, and for p-value names with values above 1.
  expect(sentences(lines, panel('volcano-plot', {}, 'score'), '')[0]).toContain('and 1.3 on the vertical axis');
  expect(sentences(lines, panel('volcano-plot', {}, 'padj', [0.2, 6]), '')[0]).toContain('and 1.3 on the vertical axis');
  // Without a choice of the user, the chart finds the column itself.
  expect(sentences(lines, { ...panel('volcano-plot'), columnMappings: {} }, '')[0]).toContain('padj = 0.05');
});

it('names the limits of the other charts', () => {
  expect(sentences(drawing('threshold'), panel('manhattan-plot'), '')).toEqual(['Lines: p = 1e-5 and p = 5e-8.']);
  expect(sentences(drawing('threshold'), panel('bar-chart', { thresholdY: 12 }), '')).toEqual(['Line: 12 on the vertical axis.']);
  // A bar chart has no line for the horizontal axis, also when an older setting is still there.
  expect(sentences(drawing('threshold'), panel('bar-chart', { thresholdX: 3, thresholdY: 12 }), '')).toEqual(['Line: 12 on the vertical axis.']);
});

it('never calls the interval of a forest plot a 95% interval, because the table does not say so', () => {
  expect(sentences(drawing('interval', 'no-effect'), panel('forest-plot'), 'Risk.').join(' ')).not.toMatch(/95|confidence/);
});

it('says what stands for the median and the quartiles of a violin', () => {
  expect(sentences(drawing('violin'), panel('violin-plot'), '')[0]).toContain('white dot is the median');
  expect(sentences(drawing('violin', 'single-value'), panel('violin-plot', { showPoints: true }), '')).toEqual([
    'Shapes show the distribution of the values, the thick line is the median, and the dashed lines are the first and the third quartile.',
    'Every small circle is one value.',
  ]);
});

it('is right also for a group that has no outline because all its values are equal', () => {
  expect(sentences(drawing('small-group-point'), panel('violin-plot'), '')).toEqual(['Groups with fewer than three values, or with equal values only, are drawn as single points.']);
});

it('explains the lines at the median survival', () => {
  expect(sentences(drawing('median-line'), panel('kaplan-meier'), 'Survival.')).toEqual(['Dashed lines mark the median survival.']);
});

it('is content after its own sentence was added', () => {
  const svg = drawing('box', 'outlier', 'violin', 'small-group-point', 'single-value', 'censored', 'interval', 'no-effect', 'chance-line', 'threshold', 'median-line');
  for (const type of ['volcano-plot', 'manhattan-plot', 'bar-chart']) {
    const chart = panel(type, { thresholdY: 2 });
    const added = sentences(svg, chart, 'A title.');
    expect(added).toHaveLength(11);
    expect(sentences(svg, chart, added.join(' '))).toEqual([]);
  }
});

it('explains the color of a pathway only when the drawing has a color scale', () => {
  const chart = { ...panel('enrichment-dot-plot'), columnMappings: { size: 'Count', significance: 'padj' } };
  expect(sentences(drawing('enrichment-dot', 'color-legend'), chart, '')).toEqual(['Each dot is one pathway; the size of a dot shows "Count", and the color of a dot shows "padj".']);
  expect(sentences(drawing('enrichment-dot'), chart, '')).toEqual(['Each dot is one pathway; the size of a dot shows "Count".']);
});

it('explains the columns of an oncoprint', () => {
  expect(sentences(drawing('alteration'), panel('oncoprint'), '')).toEqual(['Each column is one sample, and the color shows the kind of change.']);
  expect(sentences(drawing('alteration'), panel('oncoprint'), 'Each column is one sample.')).toEqual([]);
});

it('explains the bars and dots of an UpSet plot', () => {
  const chart = { ...panel('upset-plot'), columnMappings: { item: 'gene', set: 'list' } };
  const sentence = 'Each bar above the dots counts the entries of "gene" that are in exactly the lists with dark dots; the bars on the right show the size of each list.';
  expect(sentences(drawing('overlap-bar'), chart, '')).toEqual([sentence]);
  expect(sentences(drawing('overlap-bar'), chart, sentence)).toEqual([]);
  expect(sentences(drawing('overlap-bar'), { ...chart, columnMappings: {} }, '')).toEqual([sentence.replace(' of "gene"', '')]);
});
