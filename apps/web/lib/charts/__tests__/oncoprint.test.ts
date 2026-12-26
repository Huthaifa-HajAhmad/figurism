import { describe, expect, it } from 'vitest';
import type { Row } from '../values';
import { chooseSamples, countChanges, findDrawn, readOncoprint } from '../oncoprint';

const COLUMNS = { sample: 'sample', gene: 'gene', change: 'change' };
const rows = (...cells: [sample: unknown, gene: unknown, change: unknown][]): Row[] => cells.map(([sample, gene, change]) => ({ sample, gene, change }));
const read = (data: Row[], most = 20) => readOncoprint(data, COLUMNS, most);
const drawnOf = (data: Row[], most?: number) => {
  const table = read(data, most);
  return findDrawn(table, table.samples);
};
const summary = (data: Row[], most?: number) => read(data, most).genes.map(({ name, changed, total }) => `${name} ${changed}/${total}`);

describe('reading the changes of samples', () => {
  it('counts samples and not rows, and puts the gene with the most changed samples first', () => {
    const data = rows(['S1', 'TP53', 'Missense'], ['S1', 'TP53', 'Deletion'], ['S2', 'KRAS', 'Missense'], ['S3', 'KRAS', 'Missense']);
    expect(summary(data)).toEqual(['KRAS 2/3', 'TP53 1/3']);
    expect(read(data).kinds).toEqual(['Missense', 'Deletion']);
  });

  it('never says that a sample without an entry is unchanged', () => {
    const data = rows(['S1', 'TP53', 'Missense'], ['S2', 'KRAS', 'Missense']);
    const { genes } = read(data);
    expect(genes[0].cells.get('S2')).toBeUndefined();
    expect(drawnOf(data)).toMatchObject({ hasUnchanged: false, hasGaps: true, hasUnknown: false });
  });

  it('counts only samples with a result when the table also lists unchanged samples', () => {
    const data = rows(['S1', 'TP53', 'Missense'], ['S2', 'TP53', 'WT'], ['S3', 'TP53', 'not tested'], ['S4', 'TP53', ''], ['S5', 'KRAS', 'Missense']);
    const { genes } = read(data);
    // S3 and S4 are not known, and S5 is not in the table for this gene.
    expect(summary(data)).toEqual(['TP53 1/2', 'KRAS 1/1']);
    expect(genes[0].cells.get('S2')!.state).toBe('unchanged');
    expect(genes[0].cells.get('S3')!.state).toBe('unknown');
    expect(genes[0].cells.get('S4')!.state).toBe('unknown');
    expect(drawnOf(data)).toMatchObject({ hasUnchanged: true, hasUnknown: true });
  });

  it('leaves unknown results out of the total also without unchanged samples', () => {
    expect(summary(rows(['S1', 'TP53', 'Missense'], ['S2', 'TP53', 'NA'], ['S3', 'KRAS', 'Missense']))).toEqual(['TP53 1/2', 'KRAS 1/3']);
  });

  it('counts a sample whose row names no gene', () => {
    const data = rows(['S1', 'TP53', 'Missense'], ['S2', '', '']);
    expect(summary(data)).toEqual(['TP53 1/2']);
    expect(read(data).samples).toEqual(['S1', 'S2']);
    expect(read(data).notes).toEqual(['1 row that names only a sample is left out of the plot']);
  });

  it('reads several changes in one cell', () => {
    const data = rows(['S1', 'TP53', 'Missense; Amplification'], ['S2', 'TP53', 'Amplification']);
    expect([...read(data).genes[0].cells.get('S1')!.changes.keys()]).toEqual(['Missense', 'Amplification']);
  });

  it('says which rows have no mark of their own', () => {
    const data = rows(['S1', 'TP53', 'Missense'], ['S1', 'TP53', 'Missense'], ['', 'TP53', 'Missense'], ['S1', '', 'Missense']);
    expect(read(data).notes).toEqual(['2 rows without a usable value in "sample" or "gene" are left out', '1 repeated row is left out']);
  });

  it('shows the genes with the most changes and names the number of the others', () => {
    const data = rows(['S1', 'A', 'x'], ['S1', 'B', 'x'], ['S2', 'B', 'x'], ['S1', 'C', 'WT']);
    const found = read(data, 1);
    expect(found.genes.map(({ name }) => name)).toEqual(['B']);
    expect(found.notes).toEqual(['2 genes with fewer changes are left out']);
    // S2 has no change in the other genes, but it stays a sample of the table.
    expect(found.samples).toEqual(['S1', 'S2']);
  });
});

describe('the order of the samples', () => {
  it('puts samples with a change in the first gene first, and then those with a change in the second one', () => {
    const data = rows(['S0', '', ''], ['S1', 'B', 'x'], ['S2', 'A', 'x'], ['S3', 'A', 'x'], ['S3', 'B', 'x'], ['S4', 'A', 'x']);
    expect(read(data).samples).toEqual(['S3', 'S2', 'S4', 'S1', 'S0']);
  });

  it('leaves out the last samples when there is no room, and says if they have changes', () => {
    const found = read(rows(['S1', 'A', 'x'], ['S2', 'A', 'x'], ['S3', '', ''], ['S4', '', '']));
    expect(chooseSamples(found, 10)).toEqual({ samples: ['S1', 'S2', 'S3', 'S4'], note: '' });
    expect(chooseSamples(found, 2)).toEqual({
      samples: ['S1', 'S2'],
      note: '2 of 4 samples are left out, because there is no room for them. None of them has a change in these genes. The numbers beside the genes are for all samples',
    });
    expect(chooseSamples(found, 1).note).toContain('3 of 4 samples are left out, because there is no room for them. 1 of them has a change in these genes');
  });
});

describe('words that say nothing about a change', () => {
  const cellOf = (change: unknown) => read(rows(['S1', 'A', change], ['S2', 'A', 'Missense'])).genes[0].cells.get('S1')!;

  it.each(['false', 'WT', 'Diploid', 'not mutated', 'WT; Diploid'])('"%s" is unchanged', (word) => expect(cellOf(word).state).toBe('unchanged'));
  it.each(['#N/A', 'NA', 'Not profiled', 'No data', '—', '-', ';', 'WT; NA'])('"%s" is not known', (word) => expect(cellOf(word).state).toBe('unknown'));
  it.each(['Missense; WT', 'NA; Missense', 'Missense;'])('"%s" is only one change', (word) => expect([...cellOf(word).changes.keys()]).toEqual(['Missense']));
});

it('joins rows about the same cell in every order, and says which ones have no mark', () => {
  const cells: [unknown, unknown, unknown][] = [['S1', 'A', 'NA'], ['S1', 'A', 'WT'], ['S1', 'A', 'Missense'], ['S2', 'A', 'WT'], ['S2', 'A', 'NA']];
  for (const data of [rows(...cells), rows(...[...cells].reverse())]) {
    expect(summary(data)).toEqual(['A 1/2']);
    expect(read(data).notes).toEqual(['3 rows without a change are left out, because another row has a result for the same sample and gene']);
  }
});

it('explains only what is drawn', () => {
  const data = rows(['S1', 'B', 'Missense'], ['S2', 'B', 'Missense'], ['S1', 'A', 'Fusion'], ['S1', 'C', 'WT']);
  expect(drawnOf(data, 1)).toEqual({ kinds: ['Missense'], hasUnchanged: false, hasUnknown: false, hasGaps: false });
});

it('counts the changes of a large table quickly', () => {
  const data = Array.from({ length: 100_000 }, (_, i) => ({ sample: `S${i % 5000}`, gene: `G${(i * 7) % 15_000}`, change: 'Missense' }));
  const start = process.cpuUsage();
  expect(countChanges(data, COLUMNS)).toMatchObject({ sampleCount: 5000, geneCount: 15_000, kinds: ['Missense'] });
  expect(process.cpuUsage(start).user / 1000).toBeLessThan(2000);
});

it.each(['N/D', 'n/d', 'ND', 'N/A'])('reads "%s" as an unknown result and not as a change', (unknown) => {
  const data = rows(['S1', 'TP53', 'Missense'], ['S2', 'TP53', unknown]);
  expect(summary(data)).toEqual(['TP53 1/1']);
  expect(read(data).kinds).toEqual(['Missense']);
});

it('keeps a sample whose gene has no name in the number of all samples', () => {
  expect(summary(rows(['S1', 'TP53', 'Missense'], ['S2', 'TP53', 'Missense'], ['S3', '', 'Missense']))).toEqual(['TP53 2/3']);
});
