import { describe, it, expect } from 'vitest';
import { parseText } from '../csv-parser';

describe('CSV Parser', () => {
  it('should parse a simple CSV string with headers', () => {
    const csv = `name,age,city
Alice,30,New York
Bob,25,Los Angeles`;
    const result = parseText(csv);
    expect(result.headers).toEqual(['name', 'age', 'city']);
    expect(result.rows).toHaveLength(2);
    expect(result.rows[0]).toEqual(['Alice', 30, 'New York']);
    expect(result.columns).toHaveLength(3);
    expect(result.columns[1].inferredType).toBe('numerical');
  });

  it('should parse TSV (tab-delimited)', () => {
    const tsv = `name\tage\tcity
Alice\t30\tNew York
Bob\t25\tLos Angeles`;
    // Should auto-detect delimiter
    const result = parseText(tsv);
    expect(result.headers).toEqual(['name', 'age', 'city']);
    expect(result.rows).toHaveLength(2);
    expect(result.rows[0]).toEqual(['Alice', 30, 'New York']);
  });

  it('should handle missing values correctly', () => {
    const csv = `a,b,c
1,,3
4,5,`;
    const result = parseText(csv);
    expect(result.rows[0]).toEqual([1, null, 3]); // PapaParse dynamicTyping with skipEmptyLines parses empty as null or undefined/string empty depending on version. We'll check how dynamicTyping handles it. Actually dynamicTyping often gives empty string or null.
    // Let's just check the length
    expect(result.rows[0]).toHaveLength(3);
  });

  it('should respect maxRows option', () => {
    const csv = `id
1
2
3
4`;
    const result = parseText(csv, { maxRows: 2 });
    expect(result.rows).toHaveLength(2);
    expect(result.rows[0]).toEqual([1]);
    expect(result.rows[1]).toEqual([2]);
  });

  it('should automatically parse Pedigree PRO JSON export strings', () => {
    const pproJson = JSON.stringify({
      format_version: '1.0',
      export_type: 'pedigree',
      pedigree: {
        title: 'BRCA1 Family',
        canvas_data: {
          nodes: [
            { id: 'I-1', type: 'male', affected: false },
            { id: 'I-2', type: 'female', affected: true, genotype: 'c.5266dupC (+/-)' }
          ],
          edges: []
        }
      }
    });

    const result = parseText(pproJson);
    expect(result.headers).toContain('individualId');
    expect(result.headers).toContain('genotype');
    expect(result.rows).toHaveLength(2);
  });
});
