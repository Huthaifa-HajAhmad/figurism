import { describe, it, expect } from 'vitest';
import { inferColumnTypes } from '../column-inference';

describe('Column Inference', () => {
  it('infers numerical columns correctly', () => {
    const headers = ['age'];
    const rows = [[25], [30], [35], [null], [40]];
    const profiles = inferColumnTypes(headers, rows);
    
    expect(profiles[0].inferredType).toBe('numerical');
    expect(profiles[0].min).toBe(25);
    expect(profiles[0].max).toBe(40);
    expect(profiles[0].mean).toBe(32.5);
    expect(profiles[0].median).toBe(32.5);
  });

  it('infers categorical columns correctly', () => {
    const headers = ['group'];
    const rows = [['Control'], ['Treatment'], ['Control'], ['Treatment'], ['Treatment']];
    const profiles = inferColumnTypes(headers, rows);
    
    expect(profiles[0].inferredType).toBe('categorical');
    expect(profiles[0].categories).toContain('Control');
    expect(profiles[0].categories).toContain('Treatment');
  });

  it('infers text columns for high cardinality strings', () => {
    const headers = ['description'];
    const rows = [['A desc'], ['Another desc'], ['Third desc'], ['Fourth'], ['Fifth']];
    const profiles = inferColumnTypes(headers, rows);
    
    expect(profiles[0].inferredType).toBe('text');
  });

  it('infers date columns', () => {
    const headers = ['event_date'];
    const rows = [['2023-01-01'], ['2023-02-01'], ['2023-03-01']];
    const profiles = inferColumnTypes(headers, rows);
    
    expect(profiles[0].inferredType).toBe('date');
  });

  it('infers boolean columns', () => {
    const headers = ['is_active'];
    const rows = [['Yes'], ['No'], ['True'], ['false'], ['1']];
    const profiles = inferColumnTypes(headers, rows);
    
    expect(profiles[0].inferredType).toBe('boolean');
  });

  it('infers genomic_id columns (gene symbols) based on heuristics', () => {
    const headers = ['gene_symbol'];
    const rows = [['BRCA1'], ['TP53'], ['MTHFR']];
    const profiles = inferColumnTypes(headers, rows);
    
    expect(profiles[0].inferredType).toBe('genomic_id');
  });

  it('infers genomic_id columns (rsIDs)', () => {
    const headers = ['variant'];
    const rows = [['rs123'], ['rs456'], ['rs789']];
    const profiles = inferColumnTypes(headers, rows);
    
    expect(profiles[0].inferredType).toBe('genomic_id');
  });

  it('uses column name heuristics to boost confidence', () => {
    // even with numbers, a column named p_value will boost numerical confidence
    const headers = ['p_value'];
    const rows = [[0.05], [0.01], [0.001], ['N/A']];
    const profiles = inferColumnTypes(headers, rows);
    
    expect(profiles[0].inferredType).toBe('numerical');
  });

  it('takes a column of limits such as "<0.001" for numbers, and calculates only with exact values', () => {
    const rows = [['<0.001'], ['<0.001'], ['<0.001'], [0.2], [0.4]];
    const [profile] = inferColumnTypes(['padj'], rows);
    expect(profile).toMatchObject({ inferredType: 'numerical', min: 0.2, max: 0.4 });
    const [onlyLimits] = inferColumnTypes(['padj'], rows.slice(0, 3));
    expect(onlyLimits.inferredType).toBe('numerical');
    expect(onlyLimits.min).toBeUndefined();
  });

  it('describes the whole column, not only its first rows', () => {
    const rows = Array.from({ length: 1000 }, (_, i) => [i === 900 ? null : i]);
    expect(inferColumnTypes(['value'], rows)[0]).toMatchObject({ max: 999, totalCount: 1000, nullCount: 1 });
  });

  it('handles very long columns', () => {
    const rows = Array.from({ length: 200_000 }, (_, i) => [i]);
    expect(inferColumnTypes(['value'], rows)[0].max).toBe(199_999);
  });

  it('does not take labels that end in a number for dates', () => {
    const rows = [['Sample 1'], ['Sample 2'], ['Sample 3']];
    expect(inferColumnTypes(['label'], rows)[0].inferredType).not.toBe('date');
  });

  it('recognizes written dates and Date objects', () => {
    expect(inferColumnTypes(['a'], [['3 March 2024'], ['Apr 5, 2024']])[0].inferredType).toBe('date');
    expect(inferColumnTypes(['a'], [[new Date()], [new Date()]])[0].inferredType).toBe('date');
  });

  it('recognizes gene symbols of any usual shape', () => {
    const rows = [['VEGFA'], ['PIK3CA'], ['CDKN2A'], ['HLA-A'], ['Trp53']];
    expect(inferColumnTypes(['gene'], rows)[0].inferredType).toBe('genomic_id');
  });
});

it('does not count words for a missing value against a column of numbers', () => {
  const typeOf = (values: unknown[]) => inferColumnTypes(['x'], values.map((value) => [value]))[0].inferredType;
  expect(typeOf([2, 'NA', 5, 7, 'n/a'])).toBe('numerical');
  expect(typeOf(['.', 'NA', 3])).toBe('numerical');
  expect(typeOf(['NA', 'NA'])).not.toBe('numerical');
  expect(typeOf([2, 'high', 5, 'low'])).not.toBe('numerical');
});

it('does not take gene names such as SEP-2 for dates', () => {
  const [marker] = inferColumnTypes(['marker'], [['SEP-2'], ['MAR-1'], ['DEC 1'], ['OCT-4']]);
  expect(marker.inferredType).not.toBe('date');
  expect(inferColumnTypes(['seen'], [['3 Mar 2019'], ['Mar 2020']])[0].inferredType).toBe('date');
});
