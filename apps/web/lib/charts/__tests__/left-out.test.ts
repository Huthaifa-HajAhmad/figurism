import { describe, expect, it } from 'vitest';
import { describeLimits, describeUnusableRows, describeUnusedValues, describeZeroPValues } from '../left-out';

describe('describeUnusableRows', () => {
  it('counts the rows and names the columns', () => {
    expect(describeUnusableRows(1, ['p'])).toBe('1 row without a usable value in "p" is left out');
    expect(describeUnusableRows(4, ['chr', 'pos', 'p'])).toBe('4 rows without a usable value in "chr", "pos" or "p" are left out');
    expect(describeUnusableRows(1, ['p', 'p'])).toBe('1 row without a usable value in "p" is left out');
  });

  it('says nothing when every row is in the figure', () => expect(describeUnusableRows(0, ['p'])).toBe(''));
});

describe('describeLimits', () => {
  const rows = [{ p: '<0.001' }, { p: 0.2 }, { p: '<0.001' }];

  it('says what happens to them, with an example', () => {
    expect(describeLimits(rows, ['p'], 'drawn')).toBe('2 values such as "<0.001" are drawn at their limits');
    expect(describeLimits(rows, ['p'], 'left out')).toBe('2 rows with only a limit, such as "<0.001", are left out');
    expect(describeLimits(rows.slice(0, 2), ['p'], 'drawn')).toBe('1 value ("<0.001") is drawn at its limit');
    expect(describeLimits(rows.slice(0, 2), ['p'], 'left out')).toBe('1 row with only a limit ("<0.001") is left out');
  });

  it('counts the drawn values, and the rows that are left out', () => {
    const points = [{ x: '<1', y: '<2' }, { x: 3, y: 4 }];
    expect(describeLimits(points, ['x', 'y'], 'drawn')).toBe('2 values such as "<1" are drawn at their limits');
    expect(describeLimits(points, ['x', 'y'], 'left out')).toBe('1 row with only a limit ("<1") is left out');
    expect(describeLimits(points, ['x', 'x'], 'drawn')).toBe('1 value ("<1") is drawn at its limit');
  });

  it('says nothing when all values are exact', () => expect(describeLimits([{ p: 1 }], ['p'], 'drawn')).toBe(''));
});

it('gives every row that is left out exactly one reason', () => {
  const rows = [{ g: 'a', v: 1 }, { g: '', v: 2 }, { g: 'a', v: 'NA' }, { g: '', v: null }, { g: '', v: '<5' }];
  expect(describeUnusedValues(rows, { values: ['v'], names: ['g'] }).filter(Boolean)).toEqual([
    '1 value without a group name is left out',
    '2 rows without a usable value in "v" are left out',
    '1 row with only a limit ("<5") is left out',
  ]);
});

it('mentions a p-value of "<0", which is drawn like 0', () => {
  expect(describeZeroPValues([{ p: '<0' }, { p: 0.01 }], 'p')).toMatch(/^1 value of 0 in "p" is drawn at/);
});
