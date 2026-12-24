import { expect, it } from 'vitest';
import { entryOf, orderNames } from '../name-order';

it('orderNames follows the user, then the data, and puts rows without a name last', () => {
  expect(orderNames(['', 'A', 'B'], undefined)).toEqual(['A', 'B', '']);
  expect(orderNames(['', 'A', 'B', 'C'], ['C', 'B'])).toEqual(['C', 'B', 'A', '']);
});

it('entryOf finds only entries of the user', () => {
  expect(entryOf({ A: '#111111' }, 'constructor')).toBeUndefined();
  expect(entryOf(JSON.parse('{"__proto__":"#222222"}'), '__proto__')).toBe('#222222');
  expect(entryOf(undefined, 'A')).toBeUndefined();
});
