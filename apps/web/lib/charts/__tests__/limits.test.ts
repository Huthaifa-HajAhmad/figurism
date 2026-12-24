import { describe, expect, it } from 'vitest';
import { readMeasurement } from '../limits';

describe('readMeasurement', () => {
  it('reads a plain number as an exact value', () => {
    expect(readMeasurement(0.02)).toEqual({ value: 0.02, limit: null });
    expect(readMeasurement('-3')).toEqual({ value: -3, limit: null });
  });

  it.each([['<0.001', 0.001, '<'], ['< 1e-10', 1e-10, '<'], ['<=0.05', 0.05, '<'], ['≤5', 5, '<'], [' >100 ', 100, '>'], ['≥ 2', 2, '>'], ['<-3', -3, '<']])(
    'reads "%s" as a limit', (cell, value, limit) => expect(readMeasurement(cell)).toEqual({ value, limit }));

  it.each([null, undefined, '', 'NA', '<', '<LOD', '< >5', 'p<0.05', true])('finds no number in %s', (cell) =>
    expect(readMeasurement(cell)).toBeNull());
});
