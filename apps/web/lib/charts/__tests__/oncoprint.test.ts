import { describe, expect, it } from 'vitest';
import type { Row } from '../values';
import { chooseSamples, readOncoprint } from '../oncoprint';

const COLUMNS = { sample: 'sample', gene: 'gene', change: 'change' };
const rows = (...cells: [sample: unknown, gene: unknown, change: unknown][]): Row[] => cells.map(([sample, gene, change]) => ({ sample, gene, change }));
const read = (data: Row[], most = 20) => readOncoprint(data, COLUMNS, most);
const summary = (data: Row[], most?: number) => read(data, most).genes.map(({ name, changed, total }) => `${name} ${changed}/${total}`);

describe('reading the changes of samples', () => {
  it('counts samples and not rows, and puts the gene with the most changed samples first', () => {
    const data = rows(['S1', 'TP53', 'Missense'], ['S1', 'TP53', 'Deletion'], ['S2', 'KRAS', 'Missense'], ['S3', 'KRAS', 'Missense']);
    expect(summary(data)).toEqual(['KRAS 2/3', 'TP53 1/3']);
    expect(read(data).kinds).toEqual(['Missense', 'Deletion']);
  });

  it('never says that a sample without an entry is unchanged', () => {
    const { genes, hasUnchanged, hasGaps, hasUnknown } = read(rows(['S1', 'TP53', 'Missense'], ['S2', 'KRAS', 'Missense']));
    expect(genes[0].cells.get('S2')).toBeUndefined();
    expect({ hasUnchanged, hasGaps, hasUnknown }).toEqual({ hasUnchanged: false, hasGaps: true, hasUnknown: false });
  });

  it('counts only samples with a result when the table also lists unchanged samples', () => {
    const data = rows(['S1', 'TP53', 'Missense'], ['S2', 'TP53', 'WT'], ['S3', 'TP53', 'not tested'], ['S4', 'TP53', ''], ['S5', 'KRAS', 'Missense']);
    const { genes, hasUnchanged, hasUnknown } = read(data);
    // S3 and S4 are not known, and S5 is not in the table for this gene.
    expect(summary(data)).toEqual(['TP53 1/2', 'KRAS 1/1']);
    expect(genes[0].cells.get('S2')!.state).toBe('unchanged');
    expect(genes[0].cells.get('S3')!.state).toBe('unknown');
    expect(genes[0].cells.get('S4')!.state).toBe('unknown');
    expect({ hasUnchanged, hasUnknown }).toEqual({ hasUnchanged: true, hasUnknown: true });
  });

  it('leaves unknown results out of the total also without unchanged samples', () => {
    expect(summary(rows(['S1', 'TP53', 'Missense'], ['S2', 'TP53', 'NA'], ['S3', 'KRAS', 'Missense']))).toEqual(['TP53 1/2', 'KRAS 1/3']);
  });

  it('counts a sample whose row names no gene', () => {
    const data = rows(['S1', 'TP53', 'Missense'], ['S2', '', '']);
    expect(summary(data)).toEqual(['TP53 1/2']);
    expect(read(data).samples).toEqual(['S1', 'S2']);
    expect(read(data).notes).toEqual([]);
  });

  it('reads several changes in one cell', () => {
    const data = rows(['S1', 'TP53', 'Missense; Amplification'], ['S2', 'TP53', 'Amplification']);
    expect([...read(data).genes[0].cells.get('S1')!.changes.keys()]).toEqual(['Missense', 'Amplification']);
  });

  it('says which rows have no mark of their own', () => {
    const data = rows(['S1', 'TP53', 'Missense'], ['S1', 'TP53', 'Missense'], ['', 'TP53', 'Missense'], ['S1', '', 'Missense']);
    expect(read(data).notes).toEqual(['2 rows without a usable value in "sample" or "gene" are left out', '1 repeated row is drawn once']);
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
      note: '2 of 4 samples are left out, because there is no room for them. None of them has a change in these genes, and the numbers count them',
    });
    expect(chooseSamples(found, 1).note).toContain('3 of 4 samples are left out, because there is no room for them. 1 of them has a change in these genes');
  });
});
