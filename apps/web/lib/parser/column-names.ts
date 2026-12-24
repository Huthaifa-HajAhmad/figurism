import type { ParseError } from './types';

/** Two columns with the same name would mix their values, so the later one gets another name. */
export const describeRenamed = (names: string[]): ParseError[] =>
  names.length > 0
    ? [{ row: -1, message: `Some column names are used more than once. The later ones are now called ${names.join(', ')}.` }]
    : [];
