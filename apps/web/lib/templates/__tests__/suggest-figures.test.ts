import { describe, expect, it } from 'vitest';
import type { Row } from '@/lib/charts/values';
import { inferColumnTypes } from '@/lib/parser/column-inference';
import { recordsToRows } from '@/lib/parser/records';
import { getTemplateDefaultData } from '@/lib/sample-data/template-defaults';
import { KEY_FIGURES } from '../key-figures';
import { TemplateRegistry } from '../registry';
import { suggestFigures } from '../suggest-figures';
import { usedSlots } from '../slots';
import { readTableFacts } from '../table-facts';
import { EXAMPLE_TABLES } from './example-tables';

const suggest = (records: Row[]) => {
  const { headers, rows } = recordsToRows(records);
  return suggestFigures({ headers, rows, columns: inferColumnTypes(headers, rows) });
};
const exampleOf = (name: string) => EXAMPLE_TABLES.find((table) => table.name === name)!.rows;

describe('example tables', () => {
  it.each(EXAMPLE_TABLES.map((table) => [table.name, table] as const))('%s', (_name, { rows, accepted, never = [] }) => {
    const found = suggest(rows);
    const ids = found.map(({ template }) => template.id);
    if (accepted.length === 0) expect(ids).toEqual([]);
    else expect(accepted).toContain(ids[0]);
    expect(ids.filter((id) => never.includes(id))).toEqual([]);
    // Every suggested figure can be drawn, and every column is used once.
    for (const { template, mappings } of found) {
      const required = usedSlots(template, mappings).filter(({ name }) => !template.dataRequirements.optionalSlots.some((slot) => slot.name === name));
      expect(required.filter(({ name }) => !mappings[name])).toEqual([]);
      expect(new Set(Object.values(mappings)).size).toBe(Object.values(mappings).length);
      for (const column of Object.values(mappings)) expect(Object.keys(rows[0])).toContain(column);
    }
  });
});

describe('the built-in example of every chart', () => {
  // A violin smooths the values. The example of the violin plot has 3 values in each group, and a box plot shows them more honestly.
  const OTHER: Record<string, string> = { 'violin-plot': 'box-plot' };
  it.each(TemplateRegistry.getAll().map(({ id }) => id))('leads back to it: %s', (id) => {
    expect(suggest(getTemplateDefaultData(id))[0]?.template.id).toBe(OTHER[id] ?? id);
  });
});

describe('the reason', () => {
  const reasonFor = (name: string) => suggest(exampleOf(name))[0].reason;

  it('names facts of the table', () => {
    expect(reasonFor('tumor volume of two treatments')).toBe('"treatment" has 2 groups with 9 values each in "tumor_volume".');
    expect(reasonFor('survival of patients')).toBe('"os_months" holds times, and "os_status" says for 30 rows if the event happened (20 times).');
    expect(reasonFor('weight over days in two arms')).toBe('"day" has 5 points in time for each of the 2 entries of "arm".');
    expect(reasonFor('height and weight of adults')).toBe('"height_cm" and "weight_kg" are measured together in 40 rows.');
  });

  it('says that the same patients are in every group', () => {
    expect(reasonFor('patients before and after a treatment')).toContain('The same 12 entries of "patient_id" are in every group');
  });

  const reasonOf = (rows: Row[], id: string) => suggest(rows).find(({ template }) => template.id === id)!.reason;

  it('counts the points of each line when they are not the same', () => {
    const rows = [['Control', 5], ['Drug', 3]].flatMap(([arm, count]) => Array.from({ length: Number(count) }, (_, i) => ({ arm, day: i * 7, weight: 20.5 + i })));
    expect(reasonOf(rows, 'line-chart')).toBe('"day" has 3 to 5 points in time for each of the 2 entries of "arm".');
  });

  it('counts the pairs of a grid that have a value', () => {
    const rows = Array.from({ length: 16 }, (_, i) => ({ gene: `G${Math.floor(i / 4)}`, sample: `S${i % 4}`, expression: i % 3 === 0 ? '' : i + 0.5 }));
    expect(reasonOf(rows, 'heatmap')).toBe('"expression" has values for 10 of the 16 pairs of "gene" (4) and "sample" (4).');
  });

  it('counts only the rows that a figure can draw', () => {
    const genes = Array.from({ length: 10 }, (_, i) => ({ gene: `G${i}`, log2FoldChange: i < 4 ? '' : i - 6.5, padj: i < 4 ? '' : i / 100 }));
    expect(reasonOf(genes, 'volcano-plot')).toBe('"log2FoldChange" holds the change and "padj" the p-value of 6 rows.');
    const samples = Array.from({ length: 10 }, (_, i) => ({ sample: `S${i}`, PC1: i < 2 ? '' : i * 1.5, PC2: 3.5 - i }));
    expect(reasonOf(samples, 'embedding-plot')).toBe('"PC1" and "PC2" are the coordinates of 8 samples or cells.');
  });

  it('is different for every suggested figure', () => {
    for (const { rows } of EXAMPLE_TABLES) {
      const reasons = suggest(rows).map(({ reason }) => reason);
      expect(new Set(reasons).size).toBe(reasons.length);
    }
  });
});

describe('the columns', () => {
  it('never uses the patient as the group', () => {
    expect(suggest(exampleOf('patients before and after a treatment'))[0].mappings).toEqual({ x: 'visit', y: 'crp' });
  });

  it('does not draw a number that only repeats for each patient', () => {
    const rows = [1, 2, 3, 4].flatMap((p) => ['A', 'B', 'C'].map((drug, d) => ({ patient_id: `P-${p * 7}`, age: 40 + p, drug, crp: p * 1.7 + d })));
    expect(suggest(rows).flatMap(({ mappings }) => Object.values(mappings))).not.toContain('age');
  });

  it('uses the error of a mean as the error, and not as a value', () => {
    expect(suggest(exampleOf('means with their errors'))[0].mappings).toEqual({ x: 'group', y: 'mean', yError: 'sd' });
  });

  it('puts the parts that add up to 100 percent into one bar', () => {
    expect(suggest(exampleOf('percent of cell types in each condition'))[0].mappings).toEqual({ category: 'condition', segment: 'cell_type', value: 'percent' });
  });
});

describe('column names of common programs', () => {
  /** 10 rows. A cell depends on the row and on nothing else. */
  const table = (columns: Record<string, (i: number) => unknown>): Row[] =>
    Array.from({ length: 10 }, (_, i) => Object.fromEntries(Object.entries(columns).map(([name, cell]) => [name, cell(i)])));

  it.each([
    ['PC1', 'PC2'], ['UMAP_1', 'UMAP_2'], ['tSNE_1', 'tSNE_2'], ['PC1 (45.2%)', 'PC2 (12.1%)'], ['Dim.1', 'Dim.2'],
  ])('finds the coordinates %s and %s', (first, second) => {
    const [best] = suggest(table({ sample: (i) => `S${i}`, [first]: (i) => i * 1.5 - 4, [second]: (i) => 3 - i * 0.7, cluster: (i) => (i % 2 ? 'a' : 'b') }));
    expect(best.template.id).toBe('embedding-plot');
    expect(best.mappings).toMatchObject({ dim1: first, dim2: second, color: 'cluster', label: 'sample' });
  });

  it('understands the usual enrichment programs', () => {
    const find = (columns: Record<string, (i: number) => unknown>) => {
      const [best] = suggest(table(columns));
      expect(best.template.id).toBe('enrichment-dot-plot');
      return best.mappings;
    };
    const p = (i: number) => (i + 1) / 1000;
    const name = (i: number) => `Response to factor ${i}`;
    expect(find({ ID: (i) => `GO:${i}`, Description: name, GeneRatio: (i) => `${i + 3}/310`, BgRatio: (i) => `${i + 90}/18000`, pvalue: p, 'p.adjust': p, qvalue: p, Count: (i) => i + 3 }))
      .toEqual({ pathway: 'Description', ratio: 'GeneRatio', size: 'Count', significance: 'p.adjust' });
    expect(find({ pathway: name, pval: p, padj: p, ES: (i) => 0.5 - i / 10, NES: (i) => 2 - i / 3, size: (i) => 40 + i }))
      .toEqual({ pathway: 'pathway', ratio: 'NES', size: 'size', significance: 'padj' });
    expect(find({ Term: name, Overlap: (i) => `${i + 3}/90`, 'P-value': p, 'Adjusted P-value': p, 'Odds Ratio': (i) => 1.5 + i / 9 }))
      .toMatchObject({ pathway: 'Term', ratio: 'Odds Ratio', significance: 'Adjusted P-value' });
  });

  it('knows a score with a diagnosis, but not every score with labels', () => {
    const [best] = suggest(table({ risk_score: (i) => i / 10, diagnosis: (i) => (i % 3 ? 'yes' : 'no'), model: (i) => (i < 5 ? 'a' : 'b') }));
    expect(best).toMatchObject({ template: { id: 'roc-curve' }, mappings: { score: 'risk_score', outcome: 'diagnosis', group: 'model' } });
    const plain = suggest(table({ label: (i) => (i % 2 ? 'x' : 'y'), score: (i) => i, group: (i) => (i < 5 ? 'a' : 'b') }));
    expect(plain.map(({ template }) => template.id)).not.toContain('roc-curve');
  });
});

describe('names that promise more than the values hold', () => {
  it.each<[string, string, Row[]]>([
    ['a status that is no event', 'kaplan-meier', Array.from({ length: 12 }, (_, i) => ({ days: i + 3, status: ['open', 'closed', 'waiting'][i % 3] }))],
    ['limits on the wrong side', 'forest-plot', [1, 2, 3].map((i) => ({ study: `S${i}`, or: i, lower: i + 1, upper: i + 2 }))],
    ['chromosomes that do not exist', 'manhattan-plot', [1, 2, 3].map((i) => ({ chr: `plate ${i}`, position: i, pvalue: 0.1 }))],
    ['p values above 1', 'volcano-plot', [1, 2, 3].map((i) => ({ gene: `G${i}`, log2fc: i - 2, pvalue: i * 40 }))],
    ['a family without parents', 'pedigree-tree', [1, 2, 3].map((i) => ({ id: `P${i}`, sex: i % 2 ? 'M' : 'F', affected: i % 2 }))],
    ['an overlap that lists genes', 'enrichment-dot-plot', [1, 2, 3].map((i) => ({ pathway: `Repair ${i}`, overlap: 'BRCA1, TP53', count: i + 9, padj: i / 100 }))],
    ['positions with fractions', 'mutation-lollipop', [1.5, 2.5, 3.5].map((pos) => ({ pos, count: 2 }))],
    ['rates above 1', 'roc-curve', [1, 2, 3].map((i) => ({ sensitivity: i * 30, fpr: i * 10 }))],
  ])('%s: no %s', (_name, id, rows) => {
    expect(suggest(rows).map(({ template }) => template.id)).not.toContain(id);
  });
});

it('suggests a family tree for a family drawing', () => {
  const [first] = suggestFigures({ headers: ['a'], rows: [[1]], columns: [], canvasData: { nodes: [], edges: [] } as never });
  expect(first.template.id).toBe('pedigree-tree');
});

it('is fast for a table with many columns', () => {
  const headers = ['group', ...Array.from({ length: 599 }, (_, c) => `gene_${c}`)];
  const rows = Array.from({ length: 2000 }, (_, i) => headers.map((_, c) => (c === 0 ? `Group ${i % 10}` : ((i * 31 + c * 17) % 997) / 7)));
  const table = { headers, rows, columns: inferColumnTypes(headers, rows) };
  // The time of the processor, because other programs can make the computer slow.
  const start = process.cpuUsage();
  expect(suggestFigures(table).length).toBeGreaterThan(0);
  // It took 20 seconds when every column was compared with every group. The limit leaves room for a slow computer.
  expect(process.cpuUsage(start).user / 1000).toBeLessThan(6000);
});

it('suggests nothing without data', () => {
  expect(suggestFigures({ headers: [], rows: [], columns: [] })).toEqual([]);
});

describe('values that a figure cannot draw', () => {
  const idsOf = (rows: Row[]) => suggest(rows).map(({ template }) => template.id);
  const reasonOf = (rows: Row[], id: string) => suggest(rows).find(({ template }) => template.id === id)?.reason;
  const grid = (value: string, cell: (i: number) => unknown): Row[] =>
    Array.from({ length: 9 }, (_, i) => ({ cohort: `Cohort ${'ABC'[Math.floor(i / 3)]}`, drug: `Drug ${'XYZ'[i % 3]}`, [value]: cell(i) }));

  it('need several points for a line', () => {
    expect(idsOf([0, 7, 14, 21].map((day) => ({ day, weight: day === 0 ? 20 : '' })))).not.toContain('line-chart');
  });

  it('are not counted for the bars, which leave out limits', () => {
    const rows = grid('score', (i) => (i === 4 ? '<0.01' : i * 1.5 + 1));
    expect(reasonOf(rows, 'heatmap')).toContain('one value for each pair');
    expect(reasonOf(rows, 'bar-chart')).toContain('values for 8 of the 9 pairs');
    expect(idsOf(grid('score', (i) => `<0.0${i + 1}`))).not.toContain('bar-chart');
  });

  it('are not parts of a whole because their name says "total"', () => {
    expect(idsOf(grid('total_cholesterol', (i) => 150 + i * 10))).not.toContain('composition-breakdown');
    for (const name of ['total', 'n_total', 'patients_total']) expect(idsOf(grid(name, (i) => 15 + i))).toContain('composition-breakdown');
  });

  it('give no reason about zero rows', () => {
    const rows = [1, 2, 3].map((chr) => ({ name: '', chr, position: chr * 1000, change: '', p: 'NA', ratio: 0.5, pvalue: 0.01 }));
    const { headers, rows: cells } = recordsToRows(rows);
    const facts = readTableFacts({ headers, rows: cells, columns: inferColumnTypes(headers, cells) });
    expect(KEY_FIGURES['volcano-plot'](facts, { x: 'change', y: 'pvalue' })).toBeNull();
    expect(KEY_FIGURES['manhattan-plot'](facts, { chromosome: 'chr', position: 'position', pvalue: 'p' })).toBeNull();
    expect(KEY_FIGURES['enrichment-dot-plot'](facts, { pathway: 'name', ratio: 'ratio', significance: 'pvalue' })).toBeNull();
  });

  it('writes one row as one row', () => {
    const rows = [1, 2, 3].map((i) => ({ pathway: i === 1 ? 'Apoptosis' : '', gene_ratio: i / 10, padj: i / 1000 }));
    expect(reasonOf(rows, 'enrichment-dot-plot')).toBe('"pathway" names 1 pathway, with "gene_ratio" and "padj" for each.');
  });
});

it('gives a list that nobody can change for the next caller', () => {
  const { headers, rows } = recordsToRows(exampleOf('height and weight of adults'));
  const table = { headers, rows, columns: inferColumnTypes(headers, rows) };
  const { length } = suggestFigures(table);
  expect(() => (suggestFigures(table) as unknown[]).pop()).toThrow();
  expect(suggestFigures(table)).toHaveLength(length);
});
