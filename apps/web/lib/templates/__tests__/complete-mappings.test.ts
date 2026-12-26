import { inferColumnTypes } from '@/lib/parser/column-inference';
import { describe, expect, it } from 'vitest';
import { completeMappings } from '../column-matching';
import { TemplateRegistry } from '../registry';

const volcano = TemplateRegistry.getById('volcano-plot')!;
const columns = [
  { name: 'log2FoldChange', inferredType: 'numerical' as const },
  { name: 'padj', inferredType: 'numerical' as const },
  { name: 'gene_symbol', inferredType: 'genomic_id' as const },
];

describe('completeMappings', () => {
  it.each([
    ['DESeq2', ['pvalue', 'padj'], 'padj'],
    ['limma', ['P.Value', 'adj.P.Val'], 'adj.P.Val'],
    ['Seurat', ['p_val', 'p_val_adj'], 'p_val_adj'],
    ['edgeR', ['PValue', 'FDR'], 'FDR'],
    ['Storey', ['pvalue', 'qvalue'], 'qvalue'],
    ['snake case', ['p_value', 'q_value'], 'q_value'],
    ['clusterProfiler', ['pvalue', 'p.adjust'], 'p.adjust'],
    ['spelled out', ['pvalue', 'adjusted_p_value'], 'adjusted_p_value'],
    ['short', ['pvalue', 'adj_pvalue'], 'adj_pvalue'],
    ['statsmodels', ['pvalue', 'FDR_BH'], 'FDR_BH'],
    ['q only', ['pvalue', 'q'], 'q'],
    ['Bonferroni', ['pvalue', 'p_bonferroni'], 'p_bonferroni'],
    ['the method only', ['pvalue', 'Bonferroni'], 'Bonferroni'],
    ['Holm', ['pvalue', 'holm'], 'holm'],
    ['Benjamini-Hochberg', ['pvalue', 'BH'], 'BH'],
    ['corrected', ['pvalue', 'p_corrected'], 'p_corrected'],
    ['a quality score', ['pvalue', 'q_score'], 'pvalue'],
    ['another adjusted value', ['pvalue', 'adjusted_mean'], 'pvalue'],
  ])('prefers the p-value that is corrected for many tests: %s', (_tool, names, expected) => {
    const table = ['log2FoldChange', ...names].map((name) => ({ name, inferredType: 'numerical' as const }));
    expect(completeMappings(volcano, table, {}).y).toBe(expected);
  });

  it('fills the roles that the user did not choose', () => {
    expect(completeMappings(volcano, columns, {})).toEqual({ x: 'log2FoldChange', y: 'padj', label: 'gene_symbol' });
  });

  it('keeps the choice of the user', () => {
    expect(completeMappings(volcano, columns, { y: 'log2FoldChange' }).y).toBe('log2FoldChange');
  });

  it('does not suggest a column that the user chose for another role', () => {
    const table = ['a', 'b'].map((name) => ({ name, inferredType: 'numerical' as const }));
    expect(completeMappings(TemplateRegistry.getById('scatter-plot')!, table, { y: 'a' })).toMatchObject({ x: 'b', y: 'a' });
  });

  it('keeps an optional role empty when the user emptied it', () => {
    expect(completeMappings(volcano, columns, { label: '' }).label).toBe('');
  });

  it('forgets roles of another chart and columns that the data does not have', () => {
    const result = completeMappings(volcano, columns, { color: 'padj', x: 'deleted_column' });
    expect(result).not.toHaveProperty('color');
    expect(result.x).toBe('log2FoldChange');
  });
});

it.each([
  [{ fpr: 'fpr' }, { fpr: 'fpr', tpr: 'tpr' }],
  [{ score: 'score' }, { score: 'score', outcome: 'outcome' }],
])('completes the kind of table that the user started to choose: %o', (chosen, expected) => {
  const types = { fpr: 'numerical', tpr: 'numerical', score: 'numerical', outcome: 'boolean' } as const;
  const table = Object.entries(types).map(([name, inferredType]) => ({ name, inferredType }));
  expect(completeMappings(TemplateRegistry.getById('roc-curve')!, table, chosen)).toEqual(expected);
});

describe('groups that are written as numbers', () => {
  const profile = (name: string, values: number[]) => ({ name, inferredType: 'numerical' as const, uniqueCount: new Set(values).size, sampleValues: values.slice(0, 5) });
  const table = [profile('treatment', [0, 1, 0, 1]), profile('tumor_volume', [10, 11, 12, 13, 14, 15, 16, 17])];

  it.each([
    ['box-plot', { x: 'treatment', y: 'tumor_volume' }],
    ['bar-chart', { x: 'treatment', y: 'tumor_volume' }],
    ['violin-plot', { group: 'treatment', value: 'tumor_volume' }],
  ])('are the groups of a %s, and not its values', (id, mappings) => {
    expect(completeMappings(TemplateRegistry.getById(id)!, table, {})).toEqual(mappings);
    expect(completeMappings(TemplateRegistry.getById(id)!, [...table].reverse(), {})).toEqual(mappings);
  });

  it('stay the last choice when a column holds names', () => {
    const arms = { name: 'arm', inferredType: 'categorical' as const, uniqueCount: 2, sampleValues: ['A', 'B'] };
    expect(completeMappings(TemplateRegistry.getById('box-plot')!, [profile('score', [1, 2, 3]), arms], {})).toEqual({ x: 'arm', y: 'score' });
  });
});

it.each([
  ['bar-chart', ['sample', 'treatment_dose'], [['S1', 0], ['S2', 10], ['S3', 50], ['S4', 100]], { x: 'sample', y: 'treatment_dose' }],
  ['bar-chart', ['patient', 'treatment_dose'], [['P1', 0], ['P2', 10], ['P3', 50], ['P4', 100]], { x: 'patient', y: 'treatment_dose' }],
  ['scatter-plot', ['age', 'treatment_dose'], [[40, 0], [50, 10], [60, 50], [70, 100]], { x: 'age', y: 'treatment_dose' }],
  ['line-chart', ['day', 'treatment_dose'], [[0, 0], [7, 10], [14, 50], [21, 100]], { x: 'day', y: 'treatment_dose' }],
])('keeps the only numbers for the values of a %s: %j', (id, headers, rows, mappings) => {
  expect(completeMappings(TemplateRegistry.getById(id)!, inferColumnTypes(headers, rows), {})).toEqual(mappings);
});

it('uses the groups 0 and 1 also when one of them is missing', () => {
  const columns = inferColumnTypes(['treatment', 'tumor_volume'], [[0, 10], [1, 20], [0, 12], [1, 22], ['NA', 15], [0, 11], [1, 25]]);
  expect(completeMappings(TemplateRegistry.getById('box-plot')!, columns, {})).toEqual({ x: 'treatment', y: 'tumor_volume' });
  expect(TemplateRegistry.getPossible(columns).map(({ id }) => id)).toEqual(expect.arrayContaining(['box-plot', 'violin-plot', 'bar-chart']));
});
