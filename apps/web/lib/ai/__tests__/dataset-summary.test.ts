import { expect, it } from 'vitest';
import { summarizeDataset } from '../dataset-summary';
import { inferColumnTypes } from '../../parser/column-inference';

const headers = ['group', 'dose', 'response', 'pvalue'];
const rows: unknown[][] = Array.from({ length: 20 }, (_, i) => [
  i % 4 === 0 ? 'treated' : 'control',
  i,
  i === 19 ? 500 : 2 * i,
  i < 5 ? 0.01 : 0.5,
]);
rows[3][2] = null;

const summary = summarizeDataset({ headers, rows, columns: inferColumnTypes(headers, rows) });
const text = JSON.stringify(summary);

it('reports facts that were counted in the data', () => {
  expect(summary.datasetSummary).toContain('20 rows');
  expect(text).toContain('response has 1 missing value');
  expect(text).toContain('response has 1 outlier');
  expect(text).toContain('control (n = 15)');
  expect(text).toContain('5 of 20 values in pvalue are 0.05 or lower');
});

it('counts "<0.001" as a p-value of 0.05 or lower', () => {
  const names = ['gene', 'pvalue'];
  const table = [['A', '<0.001'], ['B', '<0.05'], ['C', '>0.01'], ['D', 0.3], ['E', null], ['F', '≤0.05'], ['G', 0.05]];
  expect(JSON.stringify(summarizeDataset({ headers: names, rows: table, columns: inferColumnTypes(names, table) }))).toContain('4 of 6 values in pvalue are 0.05 or lower');
});

it('finds the strongest correlation and gives its sample size', () => {
  expect(text).toMatch(/dose and (response|pvalue)[^"]*n = (19|20)/);
});

it('suggests figures only with columns that exist', () => {
  expect(summary.suggestedFigures.length).toBeGreaterThan(0);
  for (const figure of summary.suggestedFigures) {
    for (const column of Object.values(figure.suggestedMappings)) expect(headers).toContain(column);
  }
});

it('never names a gene or a biological process that is not in the data', () => {
  expect(text).not.toMatch(/BRCA1|EGFR|VEGFA|stress response|transcriptomic/i);
});

it('does not fail on an empty table', () => {
  expect(summarizeDataset({ headers: [], rows: [], columns: [] }).datasetSummary).toContain('0 rows');
});

it('suggests the same figures as the rest of the page for a family drawing', () => {
  const drawing = { headers: ['a'], rows: [[1]], columns: [], canvasData: { nodes: [], edges: [] } as never };
  expect(summarizeDataset(drawing).suggestedFigures.map(({ templateId }) => templateId)).toEqual(['pedigree-tree']);
});
