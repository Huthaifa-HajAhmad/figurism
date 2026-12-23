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
});
