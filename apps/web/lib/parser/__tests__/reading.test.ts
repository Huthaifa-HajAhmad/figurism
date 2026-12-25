import { describe, expect, it } from 'vitest';
import { parseFile, parseText } from '../csv-parser';

const column = (text: string, options = {}) => parseText(text, options).rows.map(([cell]) => cell);

describe('identifiers', () => {
  it('keep their zeros, and the whole column stays text', () => {
    const parsed = parseText('patient,level\n007,1.5\n010,2\n123,3');
    expect(parsed.rows).toEqual([['007', 1.5], ['010', 2], ['123', 3]]);
    expect(parsed.columns.map(({ inferredType }) => inferredType)).toEqual(['text', 'numerical']);
  });

  it('are not confused with numbers that contain a zero', () => {
    expect(column('dose\n0\n0.5\n10')).toEqual([0, 0.5, 10]);
  });
});

it('does not count a cell that holds only spaces as a zero', () => {
  expect(parseText('dose;n\n  ;1\n4;2\n6;3\n5;4\n5;5\n5;6\n5;7').columns[0]).toMatchObject({ inferredType: 'numerical', min: 4 });
});

describe('a cell without a number', () => {
  it('is never read as one, because "." often stands for a missing value', () => {
    expect(column('score;n\n.;1\n-.;2\n.e5;3\n<.;4\n1.5;5')).toEqual(['.', '-.', '.e5', '<.', 1.5]);
    expect(column('score;n\n,;1\n1,5;2')).toEqual([',', 1.5]);
  });

  it('keeps words that also have a meaning in JavaScript', () => {
    expect(column('method\ntoString\nconstructor')).toEqual(['toString', 'constructor']);
  });

  it('stays text when it looks like a date that does not exist', () => {
    expect(column('time\n2024-13-01T10:00:00Z')).toEqual(['2024-13-01T10:00:00Z']);
  });

  it('keeps a month with its year', () => {
    const parsed = parseText('diagnosed;n\n03.2020;1\n10.2020;2');
    expect(parsed.rows.map(([cell]) => cell)).toEqual(['03.2020', '10.2020']);
    expect(parsed.columns[0].inferredType).not.toBe('numerical');
  });
});

describe('very large numbers', () => {
  it('are read when they have an exponent, and stay text when they are long identifiers', () => {
    expect(column('molecules;n\n1,5e20;1\n2,3e20;2')).toEqual([1.5e20, 2.3e20]);
    expect(column('id\n9007199254740991\n90071992547409931')).toEqual([9007199254740991, '90071992547409931']);
  });
});

describe('the decimal sign', () => {
  it('is found when a file uses commas', () => {
    const parsed = parseText('gene;p;level\nTP53;<0,001;1.234,5\nKIT;0,04;-3,14\nMET;;12');
    expect(parsed.rows).toEqual([['TP53', '<0.001', 1234.5], ['KIT', 0.04, -3.14], ['MET', null, 12]]);
    expect(parsed.reading).toMatchObject({ decimal: ',', chosen: {} });
  });

  it('is found in a file whose columns are separated by commas as well', () => {
    expect(parseText('a,b\n"3,14",x\n"2,5",y').rows).toEqual([[3.14, 'x'], [2.5, 'y']]);
  });

  it('is not guessed when 1,234 can also be a thousand, and the user is told', () => {
    const parsed = parseText('count;n\n1,234;1\n5,678;2');
    expect(parsed.rows[0][0]).toBe('1,234');
    expect(parsed.reading?.hints.join()).toMatch(/"count".*1,234.*decimal sign/);
    expect(parseText('count;n\n1,234;1\n5,678;2', { decimal: ',' }).rows[0][0]).toBe(1.234);
  });

  it('is also read after a plus sign, but a phone number stays text', () => {
    expect(column('change;n\n+1,5;1\n-2,3;2')).toEqual([1.5, -2.3]);
    expect(column('phone\n+491712345678')).toEqual(['+491712345678']);
  });

  it('stays the point when a file uses both signs', () => {
    expect(parseText('a;b\n3,14;2.5\n1,5;0.1').rows).toEqual([['3,14', 2.5], ['1,5', 0.1]]);
  });

  it('does not turn 1.234 into a thousand only because another column has commas', () => {
    const parsed = parseText('exons;score\n1,2;1.234\n3,4;5.678');
    expect(parsed.rows.map(([, score]) => score)).toEqual(['1.234', '5.678']);
    expect(parsed.reading?.hints[0]).toMatch(/"score".*1.234/);
  });

  it.each([
    ['a file with semicolons', 'gene;count\nTP53;1.234\nKIT;2.500'],
    ['a column with whole numbers beside them', 'gene\tcount\nTP53\t1.234\nKIT\t950'],
  ])('is asked about when 1.234 can be a thousand in %s', (_where, text) => {
    const { rows, reading } = parseText(text);
    expect(rows[0][1]).toBe(1.234);
    expect(reading?.hints).toEqual([expect.stringMatching(/"count": 1\.234 was read as a decimal number.*means 1,234/)]);
    expect(parseText(text, { decimal: ',' }).rows[0][1]).toBe(1234);
    expect(parseText(text, { decimal: '.' }).reading?.hints).toEqual([]);
  });

  it('asks about the number of a limit such as <1.234 too', () => {
    expect(parseText('gene;count\nTP53;<1.234\nKIT;2.500').reading?.hints[0]).toMatch(/: 1\.234 was read as a decimal number, about 1\./);
  });

  it.each([
    ['another number shows that the point is the decimal sign', 'p;count\n0.05;1.234\n0.5;2.500'],
    ['another number of the column does', 'score;n\n1.234;1\n2.5;2'],
    ['the file has commas and no whole numbers beside them', 'gene,score\nTP53,1.234\nKIT,2.500'],
    ['the numbers are months or identifiers', 'month;n\n03.2020;1\n04.2020;2'],
  ])('is not asked about when %s', (_why, text) => {
    expect(parseText(text).reading?.hints).toEqual([]);
  });

  it('is the one that the user chooses', () => {
    expect(column('a;b\n3,14;x', { decimal: '.' })).toEqual(['3,14']);
    expect(column('a;b\n1,234;x', { decimal: '.' })).toEqual([1234]);
    // 3.14 is neither a decimal number nor a thousand here, so it is not changed into another number.
    expect(column('a;b\n3.14;x\n1.234;y', { decimal: ',' })).toEqual(['3.14', 1234]);
  });
});

describe('the text encoding', () => {
  const file = (...bytes: number[]) => new File([new Uint8Array(bytes)], 'names.csv');
  const ascii = (text: string) => [...text].map((letter) => letter.charCodeAt(0));

  it('is found for older files from Windows', async () => {
    const parsed = await parseFile(file(...ascii('name\nM'), 0xfc, ...ascii('ller\n')));
    expect(parsed.rows).toEqual([['Müller']]);
    expect(parsed.reading).toMatchObject({ encoding: 'windows-1252' });
  });

  it('is found when the last letter of the file is the only special one', async () => {
    expect((await parseFile(file(...ascii('name\nJos'), 0xe9))).rows).toEqual([['José']]);
  });

  it('is found for UTF-8 and for UTF-16 with its mark', async () => {
    expect((await parseFile(new File(['name\nMüller\n'], 'names.csv'))).rows).toEqual([['Müller']]);
    const utf16 = [0xff, 0xfe, ...ascii('name\nMüller\n').flatMap((code) => [code, 0])];
    const parsed = await parseFile(file(...utf16));
    expect([parsed.headers, parsed.rows]).toEqual([['name'], [['Müller']]]);
  });

  it('does not matter for the end of a file that is too large to be read completely', async () => {
    const large = new File(['a,b\r1,2\r3,4\r5,6789'], 'old-mac.csv');
    Object.defineProperty(large, 'size', { value: 101 * 1024 * 1024 });
    // The last line may be cut in the middle of a number, so it is left out.
    expect((await parseFile(large)).rows).toEqual([[1, 2], [3, 4]]);
  });

  it('is the one that the user chooses', async () => {
    const polish = file(...ascii('name\n'), 0xa3, ...ascii('ucja\n'));
    expect((await parseFile(polish, { encoding: 'windows-1250' })).rows).toEqual([['Łucja']]);
  });
});

it.each(['2024-02-31T10:00:00Z', '2025-02-29T10:00:00Z', '2024-04-31T23:00:00-05:00'])('leaves the date %s as text, because this day does not exist', (date) => {
  expect(parseText(`time\n${date}\n2024-02-29T10:00:00Z`).rows).toEqual([[date], [new Date('2024-02-29T10:00:00Z')]]);
});

it('does not take the point in a month for a decimal sign', () => {
  expect(parseText('month;value\n03.2020;3,14\n04.2020;2,71').rows).toEqual([['03.2020', 3.14], ['04.2020', 2.71]]);
});

it('leaves a number as text when it is too large for a computer', () => {
  expect(parseText('code;value\n1e400;1\n-1e400;2').rows).toEqual([['1e400', 1], ['-1e400', 2]]);
});

it('does not call a column with too large numbers numerical, or ask for its decimal sign', () => {
  expect(parseText('code;value\n1e400;1\n-1e400;2').columns[0].inferredType).toBe('text');
  expect(parseText('value\n1\n2\n1.5e400').reading?.hints).toEqual([]);
});
