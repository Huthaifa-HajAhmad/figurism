import { describe, expect, it } from 'vitest';
import { TemplateRegistry } from '@/lib/templates/registry';
import { columnRoles, isEmptyCell } from '../column-roles';
import { countRows, filterRows, findWindow } from '../table-rows';

const data = [{ gene: 'TP53', p: 0.01 }, { gene: 'MYC', p: null }, { gene: 'GAPDH', p: 0.9 }];
const mark = (fill: string) => {
  const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
  circle.setAttribute('fill', fill);
  return circle;
};
const marks = new Map<Record<string, unknown>, Element>([[data[0], mark('#E07A5F')], [data[2], mark('#BDC3C7')]]);

describe('the rows of the table', () => {
  it('are counted by what the figure shows of them', () => {
    expect(countRows(data, marks)).toEqual({ all: 3, coloured: 1, 'left-out': 1 });
  });

  it('can be limited to one kind and searched, and keep their place in the table', () => {
    expect(filterRows(data, { marks, filter: 'left-out', search: '' })).toEqual([1]);
    expect(filterRows(data, { marks, filter: 'coloured', search: '' })).toEqual([0]);
    expect(filterRows(data, { marks, filter: 'all', search: ' gap ' })).toEqual([2]);
    expect(filterRows(data, { marks, filter: 'all', search: '0.01' })).toEqual([0]);
  });

  it('are drawn only near the visible part', () => {
    expect(findWindow({ scrollTop: 0, height: 340 }, 10_000)).toEqual({ first: 0, last: 25 });
    expect(findWindow({ scrollTop: 34_000, height: 340 }, 10_000)).toEqual({ first: 985, last: 1025 });
    expect(findWindow({ scrollTop: 0, height: 340 }, 3)).toEqual({ first: 0, last: 3 });
    // The list became short while the user was far below.
    expect(findWindow({ scrollTop: 510_000, height: 340 }, 3)).toEqual({ first: 3, last: 3 });
  });
});

describe('the columns of the table', () => {
  it('say what the chart does with them', () => {
    const roles = columnRoles(TemplateRegistry.getById('volcano-plot')!, { x: 'lfc', y: 'padj', label: 'gene' });
    expect(roles.get('lfc')).toMatchObject({ kind: 'x', label: 'Fold Change', isRequired: true });
    expect(roles.get('padj')).toMatchObject({ kind: 'y' });
    expect(roles.get('gene')).toMatchObject({ kind: 'name', isRequired: false });
    expect(roles.get('other')).toBeUndefined();
  });

  it('show where a value is missing', () => {
    expect([null, '', ' ', 'NA', 'n/a', 'NaN'].map(isEmptyCell)).toEqual([true, true, true, true, true, true]);
    expect([0, '0', 'Nancy', '<0.001'].map(isEmptyCell)).toEqual([false, false, false, false]);
  });
});
