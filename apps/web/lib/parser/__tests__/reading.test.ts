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
    expect(parsed.parseErrors.map(({ message }) => message).join()).toMatch(/"count".*1,234.*decimal sign/);
    expect(parseText('count;n\n1,234;1\n5,678;2', { decimal: ',' }).rows[0][0]).toBe(1.234);
  });

  it('stays the point when a file uses both signs', () => {
    expect(parseText('a;b\n3,14;2.5\n1,5;0.1').rows).toEqual([['3,14', 2.5], ['1,5', 0.1]]);
  });

  it('does not turn 1.234 into a thousand only because another column has commas', () => {
    const parsed = parseText('exons;score\n1,2;1.234\n3,4;5.678');
    expect(parsed.rows.map(([, score]) => score)).toEqual(['1.234', '5.678']);
    expect(parsed.parseErrors[0].message).toMatch(/"score".*1.234/);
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

  it('is the one that the user chooses', async () => {
    const polish = file(...ascii('name\n'), 0xa3, ...ascii('ucja\n'));
    expect((await parseFile(polish, { encoding: 'windows-1250' })).rows).toEqual([['Łucja']]);
  });
});
