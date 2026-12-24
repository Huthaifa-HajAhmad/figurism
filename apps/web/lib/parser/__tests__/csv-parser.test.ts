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
    const parsed = await parseFile(new File([text], 'family.fam'));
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

it('reads old letters in a pedigree file, and says when a phenotype is a measurement', async () => {
  const { parseFile } = await import('../csv-parser');
  // 0xfc is the letter "ü" in the old Windows encoding.
  const bytes = new Uint8Array([...'M'].map((letter) => letter.charCodeAt(0)).concat(0xfc, ...[...'ller I1 0 0 1 12.5\nA I2 0 0 1 -9\n'].map((letter) => letter.charCodeAt(0))));
  const parsed = await parseFile(new File([bytes], 'family.ped'));
  expect(parsed.rows.map(([family]) => family)).toEqual(['Müller', 'A']);
  expect(parsed.parseErrors.map(({ message }) => message)).toEqual([
    '1 phenotype is not 1 (healthy) or 2 (affected), for example 12.5. It is read as unknown.',
  ]);
});

it('says when column names are used more than once', () => {
  const parsed = parseText('a,a,b\n1,2,3');
  expect(parsed.headers).toEqual(['a', 'a_1', 'b']);
  expect(parsed.parseErrors.map(({ message }) => message)).toEqual(['Some column names are used more than once. The later ones are now called a_1.']);
});

it('does not read another JSON file as a table', async () => {
  const { parseFile } = await import('../csv-parser');
  const text = '{"gene":"TP53","val":1}';
  const file = Object.assign(new File([text], 'data.json'), { text: async () => text });
  await expect(parseFile(file)).rejects.toThrow('no family tree');
});

it('keeps all digits of a long whole number that is written with ".0"', () => {
  expect(parseText('id,x\n99999999999999999.0,1.0').rows).toEqual([['99999999999999999.0', 1]]);
});
