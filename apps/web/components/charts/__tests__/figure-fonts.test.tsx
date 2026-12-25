import React from 'react';
import { cleanup, render, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import type { FigureAnnotation } from '@/lib/figures/types';
import { getTemplateDefaultData } from '@/lib/sample-data/template-defaults';
import { inferColumnTypes } from '@/lib/parser/column-inference';
import { completeMappings } from '@/lib/templates/column-matching';
import { TemplateRegistry } from '@/lib/templates/registry';
import { ChartRenderer } from '../ChartRenderer';
import type { CanvasData } from '@/lib/pedigree/types';

afterEach(cleanup);

const styles = { title: 'Title', panelLetter: 'A', showLogRank: true, thresholdY: 1, showThresholds: true };

async function drawExample(templateId: string, config = {}, annotations: FigureAnnotation[] = []) {
  const data = getTemplateDefaultData(templateId);
  const headers = Object.keys(data[0]!);
  const columns = inferColumnTypes(headers, data.map((row) => headers.map((header) => row[header])));
  const mappings = completeMappings(TemplateRegistry.getById(templateId)!, columns, {});
  const { container } = render(
    <ChartRenderer templateId={templateId} data={data} config={{ title: 'Title', mappings, ...config }} styles={styles} annotations={annotations} />
  );
  await waitFor(() => expect(container.querySelector('svg[data-figure] text')).toBeTruthy(), { timeout: 10000 });
  return container;
}

/** The fonts of all visible texts in the figure (the lines of the grid have empty texts). A text without a font would change with the page around the figure. */
function fontsOf(container: HTMLElement): string[] {
  const texts = [...container.querySelectorAll<SVGTextElement>('svg[data-figure] text')].filter((text) => text.textContent);
  const fonts = texts.map((text) => {
    const owner = text.closest<SVGElement>('[font-family], [style*="font-family"]');
    const font = owner?.style.fontFamily || owner?.getAttribute('font-family') || 'no font';
    return font.replace(/["']/g, '').split(',')[0]!;
  });
  return [...new Set(fonts)].filter((font) => font !== 'Arial' && font !== 'Times New Roman');
}

describe('journals ask for Arial or Times New Roman, so a figure uses no other font', () => {
  it.each(TemplateRegistry.getAll().map(({ id }) => id))('%s', async (templateId) => {
    expect(fontsOf(await drawExample(templateId))).toEqual([]);
  });

  it('also in annotations', async () => {
    const annotations: FigureAnnotation[] = [
      { id: '1', type: 'text', text: 'Free text', xPercent: 50, yPercent: 50 },
      { id: '2', type: 'region', label: 'Region', xMinPercent: 10, xMaxPercent: 30 },
      { id: '3', type: 'callout', featureId: 'TP53', dx: 10, dy: 10 },
    ];
    const container = await drawExample('volcano-plot', {}, annotations);
    expect(container.textContent).toContain('Free text');
    expect(container.textContent).toContain('Region');
    expect(fontsOf(container)).toEqual([]);
  });

  it('also in the notes and symbols of a family drawing', async () => {
    // The drawing is used only when it holds the same number of people as the table.
    const people = getTemplateDefaultData('pedigree-tree').map(({ individualId }, index) => ({
      id: individualId, label: individualId, type: index === 0 ? 'pregnancy' : 'male', insideText: index === 1 ? '3' : undefined,
      age: '60', x: 100 + index * 100, y: 100, affected: false, carrier: false, deceased: false, proband: index === 2,
    }));
    const note = { id: 'n', nodeId: 'I-1', text: 'A note', color: '#000000', fontSize: 12, position: 'right' };
    const canvasData = { nodes: people, edges: [], annotations: [note] } as unknown as CanvasData;
    const container = await drawExample('pedigree-tree', { canvasData });
    expect(container.textContent).toContain('A note');
    expect(fontsOf(container)).toEqual([]);
  });
});
