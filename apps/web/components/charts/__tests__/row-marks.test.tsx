import React from 'react';
import { cleanup, render, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { toSvgFile } from '@/lib/export/svg-file';
import type { EditorStyles } from '@/lib/figures/types';
import { getTemplateDefaultData } from '@/lib/sample-data/template-defaults';
import { TemplateRegistry } from '@/lib/templates/registry';
import { inferColumnTypes } from '@/lib/parser/column-inference';
import { recordsToRows } from '@/lib/parser/records';
import { completeMappings } from '@/lib/templates/column-matching';
import { ChartRenderer } from '../ChartRenderer';
import { findLimit } from '../movable-parts';
import type { Row } from '@/lib/charts/values';
import { findMarks, findRow } from '../row-marks';

afterEach(cleanup);

async function draw(templateId: string, data = getTemplateDefaultData(templateId), styles?: EditorStyles) {
  const { headers, rows } = recordsToRows(data);
  const mappings = completeMappings(TemplateRegistry.getById(templateId)!, inferColumnTypes(headers, rows), {});
  const { container } = render(<ChartRenderer templateId={templateId} data={data} config={{ mappings }} journalPreset="nature_genetics_2col" styles={styles} />);
  await waitFor(() => expect(container.querySelector('svg[data-figure] text')).toBeTruthy());
  return { data, svg: container.querySelector<SVGSVGElement>('svg[data-figure]')! };
}

describe('charts with one mark for each row', () => {
  it.each(['volcano-plot', 'scatter-plot', 'manhattan-plot', 'forest-plot', 'mutation-lollipop', 'pedigree-tree', 'embedding-plot', 'enrichment-dot-plot', 'oncoprint'])('%s knows the row of every mark', async (id) => {
    const { data, svg } = await draw(id);
    const marks = findMarks(svg);
    expect([...marks.keys()].sort((a, b) => data.indexOf(a) - data.indexOf(b))).toEqual(data);
    for (const [row, mark] of marks) expect(findRow(mark.firstElementChild ?? mark)).toBe(row);
  });

  it('gives no mark to a row that is left out, and the next rows keep their own marks', async () => {
    const data = [{ gene: 'A', log2fc: 2, padj: 0.001 }, { gene: 'B', log2fc: null, padj: 0.5 }, { gene: 'C', log2fc: -3, padj: 0.01 }];
    const { svg } = await draw('volcano-plot', data);
    const marks = findMarks(svg);
    expect([...marks.keys()]).toEqual([data[0], data[2]]);
    expect(Number(marks.get(data[0])!.getAttribute('cx'))).toBeGreaterThan(Number(marks.get(data[2])!.getAttribute('cx')));
  });

  it.each<[string, EditorStyles, (row: Row) => boolean]>([
    ['volcano-plot', { xMin: 0 }, (row) => Number(row.log2fc) >= 0],
    ['scatter-plot', { xMin: 3 }, (row) => Number(row.x) >= 3],
    ['manhattan-plot', { yMin: 3 }, (row) => -Math.log10(Number(row.pvalue)) >= 3],
  ])('%s connects the right rows when the limits of an axis hide the others', async (id, styles, isShown) => {
    const { data, svg } = await draw(id, undefined, styles);
    const shown = data.filter(isShown);
    expect(shown.length).toBeGreaterThan(0);
    expect(shown.length).toBeLessThan(data.length);
    expect([...findMarks(svg).keys()]).toEqual(shown);
  });

  it('writes nothing about the rows into the exported file', async () => {
    const { svg } = await draw('pedigree-tree');
    expect(toSvgFile(svg)).not.toMatch(/data-row|\srow=/);
  });
});

it('the limit lines of a volcano plot know the value at a place', async () => {
  const { svg } = await draw('volcano-plot');
  const lines = [...svg.querySelectorAll('.threshold')];
  expect(lines.map((line) => findLimit(line)!.setting)).toEqual(['thresholdY', 'thresholdX', 'thresholdX']);
  const [level, left, right] = lines.map((line) => ({ x: Number(line.getAttribute('x1')), y: Number(line.getAttribute('y1')), limit: findLimit(line)! }));
  expect(level.limit.valueAt(level)).toBeCloseTo(1.301, 3);
  expect([left, right].map((line) => line.limit.valueAt(line))).toEqual([expect.closeTo(1), expect.closeTo(1)]);
});
