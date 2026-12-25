import { describe, expect, it } from 'vitest';
import { readAffectedColumn, readSex, readYesNo } from '@/lib/pedigree/clinical-values';

describe('readSex', () => {
  it.each([
    ['Male', 'male'], ['F', 'female'], ['female', 'female'], [1, 'male'], ['2', 'female'],
    ['', 'unknown'], [undefined, 'unknown'], ['0', 'unknown'],
  ])('reads %s as %s', (value, sex) => {
    expect(readSex(value)).toBe(sex);
  });
});

describe('readYesNo', () => {
  it.each([['no', false], ['false', false], ['0', false], ['', false], [null, false], ['Yes', true], ['TRUE', true], [1, true]])(
    'reads %s as %s',
    (value, result) => {
      expect(readYesNo(value)).toBe(result);
    }
  );
});

describe('readAffectedColumn', () => {
  it('reads 0/1 columns', () => {
    expect(readAffectedColumn([0, 1, ''])).toEqual([false, true, false]);
  });

  it('reads 1/2 columns, in which 1 means not affected', () => {
    expect(readAffectedColumn(['1', '2', '0'])).toEqual([false, true, false]);
  });

  it('reads words in any case', () => {
    expect(readAffectedColumn(['Affected', 'Unaffected', true, 'yes'])).toEqual([true, false, true, true]);
  });
});

it('finds "SAB" (a miscarriage) only as a word of its own', () => {
  expect(readSex('SAB at 8 weeks')).toBe('sab');
  expect(readSex('disabled')).toBe('unknown');
});
