import { expect, it } from 'vitest';
import type { CompositePanelSlot, EditorStyles } from '@/lib/figures/types';
import { findUnexplainedMarks } from '../mark-explanations';

const drawing = (...classes: string[]) => {
  const svg = document.createElement('div');
  svg.innerHTML = classes.map((name) => `<i class="${name}"></i>`).join('');
  return svg;
};
const panel = (templateId: string, styles: EditorStyles = {}, y = 'padj'): CompositePanelSlot => ({
  id: 'p', slotIndex: 0, letter: 'A', templateId, data: [], columnMappings: { y }, styles,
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
});

it('names the limits of the other charts', () => {
  expect(sentences(drawing('threshold'), panel('manhattan-plot'), '')).toEqual(['Lines: p = 1e-5 and p = 5e-8.']);
  expect(sentences(drawing('threshold'), panel('bar-chart', { thresholdY: 12 }), '')).toEqual(['Line: 12 on the vertical axis.']);
});

it('never calls the interval of a forest plot a 95% interval, because the table does not say so', () => {
  expect(sentences(drawing('interval', 'no-effect'), panel('forest-plot'), 'Risk.').join(' ')).not.toMatch(/95|confidence/);
});

it('is content after its own sentence was added', () => {
  const svg = drawing('box', 'outlier', 'violin', 'small-group-point', 'censored', 'interval', 'no-effect', 'chance-line', 'threshold');
  for (const type of ['volcano-plot', 'manhattan-plot', 'bar-chart']) {
    const chart = panel(type, { thresholdY: 2 });
    const added = sentences(svg, chart, 'A title.');
    expect(added).toHaveLength(9);
    expect(sentences(svg, chart, added.join(' '))).toEqual([]);
  }
});
