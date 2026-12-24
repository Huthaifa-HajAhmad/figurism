import { expect, it } from 'vitest';
import { readMatrix } from '../matrix';

it('keeps rows and columns without any value, so that nobody overlooks them', () => {
  const data = [
    { gene: 'TP53', sample: 'S1', value: 1 },
    { gene: 'MYC', sample: 'S1', value: 'NA' },
    { gene: 'TP53', sample: 'S2', value: null },
    { gene: '', sample: 'S3', value: 4 },
  ];
  expect(readMatrix(data, { row: 'gene', col: 'sample', value: 'value' })).toMatchObject({
    rows: ['TP53', 'MYC'],
    cols: ['S1', 'S2', 'S3'],
    values: [[1, null, null], [null, null, null]],
  });
});
