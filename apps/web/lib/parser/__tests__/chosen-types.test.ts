import { expect, it } from 'vitest';
import { applyChosenTypes, chosenTypesOf } from '../chosen-types';
import { inferColumnTypes } from '../column-inference';

it('a type that the user chose stays, and the others follow the values', () => {
  const columns = inferColumnTypes(['grade', 'constructor', 'value'], [[1, 'a', 2.5], [2, 'b', 3.5]]);
  const read = applyChosenTypes(columns, { grade: 'categorical' });
  expect(read.map(({ inferredType }) => inferredType)).toEqual(['categorical', columns[1].inferredType, 'numerical']);
  expect(chosenTypesOf(read)).toEqual({ grade: 'categorical' });
  expect(chosenTypesOf(columns)).toEqual({});
});
