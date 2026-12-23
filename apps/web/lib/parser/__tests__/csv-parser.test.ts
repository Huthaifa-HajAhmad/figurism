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

describe('PLINK pedigree files (.ped, .fam)', () => {
  it('reads the six standard columns, which have no header row', async () => {
    const { parseFile } = await import('../csv-parser');
    const text = 'FAM1 dad 0 0 1 1\nFAM1 kid dad 0 2 2 A G\nFAM1 baby dad 0 0 -9\n';
    // The test browser (jsdom) has no File.text(), but real browsers do.
    const file = Object.assign(new File([text], 'family.fam'), { text: async () => text });
    const parsed = await parseFile(file);
    expect(parsed.headers).toEqual(['familyId', 'individualId', 'paternalId', 'maternalId', 'sex', 'affected']);
    expect(parsed.rows).toEqual([
      ['FAM1', 'dad', '', '', 'male', false],
      ['FAM1', 'kid', 'dad', '', 'female', true],
      ['FAM1', 'baby', 'dad', '', 'unknown', null],
    ]);
  });
});

it('tells the user when a very large file is read only partly', async () => {
  const { parseFile } = await import('../csv-parser');
  const file = new File(['a,b\n', '1,2\n'.repeat(10_050)], 'big.csv');
  Object.defineProperty(file, 'size', { value: 11 * 1024 * 1024 });
  const parsed = await parseFile(file);
  expect(parsed.rowCount).toBe(10_000);
  expect(parsed.parseErrors.map((error) => error.message).join()).toMatch(/first 10,000 rows/);
});
