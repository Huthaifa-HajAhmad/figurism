import { beforeEach, expect, it } from 'vitest';
import { parseText } from '@/lib/parser/csv-parser';
import { completeMappings } from '@/lib/templates/column-matching';
import { TemplateRegistry } from '@/lib/templates/registry';
import { useDataStore } from '../data-store';
import { useTemplateStore } from '../template-store';

const scatter = TemplateRegistry.getById('scatter-plot')!;
/** The columns that the editor draws after the user picked the chart. */
function pick(mappings?: Record<string, string>) {
  useTemplateStore.getState().selectTemplate(scatter, mappings);
  return completeMappings(scatter, useDataStore.getState().parsedData!.columns, useTemplateStore.getState().columnMappings);
}

beforeEach(() => {
  localStorage.clear();
  const rows = Array.from({ length: 20 }, (_, i) => `cohort ${i % 10},${i * 1.5},${40 - i}`);
  useDataStore.getState().loadData(parseText(['cohort,weight,length', ...rows].join('\n')));
});

it('draws a suggestion as it was described, without a column that it left out', () => {
  expect(pick({ x: 'weight', y: 'length' }).color).toBeFalsy();
});

it('still finds all columns for a chart that the user picked without a suggestion', () => {
  expect(pick().color).toBe('cohort');
});

it('does not add a column to a suggestion that the user chose for an optional role in an earlier figure', () => {
  localStorage.setItem('figurism_column_names_v1', JSON.stringify({ names: [{ chart: 'scatter-plot', role: 'color', column: 'cohort' }] }));
  expect(pick({ x: 'weight', y: 'length' }).color).toBeFalsy();
  expect(pick().color).toBe('cohort');
});
