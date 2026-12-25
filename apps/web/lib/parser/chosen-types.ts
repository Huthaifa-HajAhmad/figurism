import type { ColumnProfile, ColumnType } from './types';

/** The types that the user gave to columns, by the name of the column. */
export const chosenTypesOf = (columns: ColumnProfile[]): Record<string, ColumnType> =>
  Object.fromEntries(columns.filter(({ isTypeChosen }) => isTypeChosen).map(({ name, inferredType }) => [name, inferredType]));

/** Puts the choices of the user in place of the types that were found in the values. */
export const applyChosenTypes = (columns: ColumnProfile[], chosen: Record<string, ColumnType> = {}): ColumnProfile[] =>
  columns.map((column) => (Object.hasOwn(chosen, column.name) ? { ...column, inferredType: chosen[column.name], isTypeChosen: true } : column));
