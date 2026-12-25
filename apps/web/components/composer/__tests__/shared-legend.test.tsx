import React from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { textWidth } from '@/components/charts/chart-notes';
import { assembleCompositeSvg } from '@/lib/export/composite-exporter';
import type { CompositePanelSlot } from '@/lib/figures/types';
import { createPaperFigure } from '@/lib/papers/paper';
import { openPaper, paperWith } from '@/test/papers';
import { CompositeCanvas } from '../CompositeCanvas';
import { computeCompositeLayout } from '@/lib/papers/layout-math';
import { createSharedLegend } from '../shared-legend';
import { SharedLegendView } from '../SharedLegendView';

const panel = (slotIndex: number, templateId: string, data: object[], columnMappings: Record<string, string>, colors?: string[]): CompositePanelSlot => ({
  id: `p${slotIndex}`, slotIndex, letter: 'AB'[slotIndex]!, templateId, data, columnMappings, styles: { colors },
});
const rows = (...arms: string[]) => arms.map((arm, i) => ({ arm, day: i, level: i + 1 }));

// The two panels have the same groups in a different order, so each one alone would colour them differently.
const panels = [
  panel(0, 'bar-chart', rows('Drug', 'Placebo'), { x: 'arm', y: 'level' }),
  panel(1, 'line-chart', rows('Placebo', 'Drug', 'Sham'), { x: 'day', y: 'level', color: 'arm' }),
];

describe('createSharedLegend', () => {
  it('lists every group of the panels once, each with its own colour', () => {
    const legend = createSharedLegend(panels, ['#111111', '#222222', '#333333'], 600)!;
    expect(legend.items.map(({ label, color }) => [label, color])).toEqual([
      ['Drug', '#111111'], ['Placebo', '#222222'], ['Sham', '#333333'],
    ]);
    expect(legend.hasRepeatedColors).toBe(false);
  });

  it('takes the colours of the first panel that shows groups, and never those of a heatmap', () => {
    const heatmap = panel(0, 'heatmap', rows('a', 'b'), { x: 'arm', y: 'day', value: 'level' }, ['#0D7377', '#F7F7F7', '#E07A5F']);
    const bars = panel(1, 'bar-chart', rows('Drug', 'Placebo'), { x: 'arm', y: 'level' }, ['#111111', '#222222']);
    const lines = panel(2, 'line-chart', rows('Drug', 'Placebo'), { x: 'day', y: 'level', color: 'arm' }, ['#333333', '#444444']);
    // The panels stand in the list in the order in which the user added them.
    const legend = createSharedLegend([lines, bars, heatmap], undefined, 600)!;
    expect(legend.items.map(({ color }) => color)).toEqual(['#111111', '#222222']);
  });

  it('starts a new line when the figure is too narrow, and needs more height then', () => {
    const wide = createSharedLegend(panels, ['#111111', '#222222', '#333333'], 600)!;
    const narrow = createSharedLegend(panels, ['#111111', '#222222', '#333333'], 150)!;
    expect(new Set(wide.items.map((item) => item.y)).size).toBe(1);
    expect(new Set(narrow.items.map((item) => item.y)).size).toBeGreaterThan(1);
    expect(narrow.height).toBeGreaterThan(wide.height);
  });

  it('breaks a name that is wider than the figure into lines', () => {
    const name = 'Carrier of a pathogenic variant in BRCA1 or BRCA2 with a positive family history';
    const legend = createSharedLegend([panel(0, 'bar-chart', rows(name, 'Control'), { x: 'arm', y: 'level' })], ['#111111', '#222222'], 336)!;
    const [long, control] = legend.items;
    expect(long.lines.join(' ')).toBe(name);
    for (const line of long.lines) expect(long.x + 16 + textWidth([line])).toBeLessThanOrEqual(336);
    expect(control.y).toBeGreaterThanOrEqual(long.y + long.lines.length * 14);
    expect(legend.height).toBeGreaterThan(control.y);
  });

  it('adds colours when the palette is too small', () => {
    const legend = createSharedLegend(panels, ['#111111', '#222222'], 600)!;
    expect(new Set(Object.values(legend.colors)).size).toBe(3);
    expect(legend.hasRepeatedColors).toBe(false);
  });

  it('reports when there are more groups than different colours', () => {
    const many = panel(0, 'bar-chart', rows(...Array.from({ length: 100 }, (_, i) => `Arm ${i}`)), { x: 'arm', y: 'level' });
    expect(createSharedLegend([many], ['#111111', '#222222'], 600)!.hasRepeatedColors).toBe(true);
  });

  it('does not exist when no panel has groups', () => {
    expect(createSharedLegend([panel(0, 'volcano-plot', rows('a'), {})], ['#111111'], 600)).toBeNull();
  });
});

describe('a figure with a shared legend', () => {
  afterEach(cleanup);
  const legend = createSharedLegend(panels, ['#111111', '#222222', '#333333'], 600)!;

  async function renderCanvas() {
    const { container } = render(
      <CompositeCanvas
        layout={{ journalPreset: '', canvasWidth: 600, slots: computeCompositeLayout('1x2', 600, 300 - legend.height, 16), visiblePanels: panels, legend, lostSlots: [], waitingSlots: [], hiddenCount: 0 }}
        figure={createPaperFigure({ canvasHeight: 300 })}
        paletteId={null}
      />
    );
    await waitFor(() => expect(container.querySelectorAll('svg[data-figure]')).toHaveLength(2), { timeout: 10000 });
    return container;
  }

  it('gives a group the same colour in every panel and hides the legends of the panels', async () => {
    const container = await renderCanvas();
    const bars = [...container.querySelectorAll('.bar')].map((bar) => bar.getAttribute('fill'));
    const lines = [...container.querySelectorAll('.line')].map((line) => line.getAttribute('stroke'));
    expect(bars).toEqual(['#111111', '#222222']);
    expect(lines).toEqual(['#222222', '#111111', '#333333']);
    expect(container.querySelectorAll('.legend-item')).toHaveLength(0);
  });

  it('is exported with its legend below the panels', async () => {
    const container = await renderCanvas();
    const slots = computeCompositeLayout('1x2', 600, 300 - legend.height, 16);
    const svg = assembleCompositeSvg(container, { totalWidth: 600, totalHeight: 300, slots, panels });
    const exported = svg.querySelector('[data-shared-legend]')!;
    expect(exported.textContent).toBe('DrugPlaceboSham');
    expect(exported.querySelector('text')!.getAttribute('font-family')).toMatch(/^Arial,/);
    expect(exported.getAttribute('y')).toBe(String(300 - legend.height));
  });
});

describe('the page of a figure', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status: 401 })));
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('shows the legend when the user switches it on', async () => {
    const { container } = await openPaper(paperWith());
    expect(container.querySelector('[data-shared-legend]')).toBeNull();
    fireEvent.click(screen.getByLabelText('Shared legend'));
    // The box plot compares these two groups.
    expect(container.querySelector('[data-shared-legend]')!.textContent).toBe('ControlTreated');
  });

  it('explains why there is no legend when no panel has groups', async () => {
    const { container } = await openPaper(paperWith());
    fireEvent.click(screen.getByLabelText('Shared legend'));
    fireEvent.click(screen.getAllByTitle('Remove panel')[1]!);
    expect(container.querySelector('[data-shared-legend]')).toBeNull();
    expect(screen.getByText(/no panel has groups/i)).toBeTruthy();
  });
});

it('createSharedLegend keeps the colours and the order that the user chose in a panel', () => {
  const [bars, lines] = panels as [CompositePanelSlot, CompositePanelSlot];
  const chosen: CompositePanelSlot[] = [
    { ...bars, styles: { nameOrder: { x: ['Placebo', 'Drug'] }, ownColors: { Drug: '#ABCDEF' } } },
    { ...lines, styles: { ownColors: { Drug: '#000000', Sham: '#FEDCBA' } } },
  ];
  const legend = createSharedLegend(chosen, ['#111111', '#222222', '#333333'], 600)!;
  expect(legend.items.map(({ label, color }) => [label, color])).toEqual([['Placebo', '#111111'], ['Drug', '#ABCDEF'], ['Sham', '#FEDCBA']]);
});

it('the texts of a shared legend follow the journal, like those of the charts', () => {
  const colors = ['#111111', '#222222', '#333333'];
  const [plain, nature] = [undefined, 'nature_double'].map((journal) => createSharedLegend(panels, colors, 600, journal)!);
  const { container } = render(<SharedLegendView legend={nature!} width={600} />);
  const svg = container.querySelector('svg')!;
  const [, , width, height] = svg.getAttribute('viewBox')!.split(' ').map(Number) as [number, number, number, number];
  const pixels = Number(svg.querySelector('text')!.getAttribute('font-size')) * (600 / width);
  expect(pixels * 0.75).toBeCloseTo(6.4, 1);
  expect(width / height).toBeCloseTo(600 / nature!.height);
  expect(nature!.height).toBeLessThan(plain!.height);
});

it('createSharedLegend uses only the colours of groups that a panel shows, whatever their names are', () => {
  const ownColors = (color: string) => Object.fromEntries([['Sham', color], ['__proto__', '#123456']]);
  const legend = createSharedLegend([
    { ...panel(0, 'bar-chart', rows('constructor', '__proto__'), { x: 'arm', y: 'level' }), styles: { ownColors: ownColors('#FF0000') } },
    { ...panel(1, 'bar-chart', rows('Sham'), { x: 'arm', y: 'level' }), styles: { ownColors: ownColors('#00FF00') } },
  ], ['#111111', '#222222', '#333333'], 600)!;
  expect(legend.items.map(({ label, color }) => [label, color])).toEqual([['constructor', '#111111'], ['__proto__', '#123456'], ['Sham', '#00FF00']]);
});
