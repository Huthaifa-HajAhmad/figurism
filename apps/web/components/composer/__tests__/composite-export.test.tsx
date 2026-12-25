import React from 'react';
import { cleanup, render, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { assembleCompositeSvg } from '@/lib/export/composite-exporter';
import type { CompositePanelSlot } from '@/lib/figures/types';
import { createPaperFigure } from '@/lib/papers/paper';
import { CompositeCanvas } from '../CompositeCanvas';
import { computeCompositeLayout } from '@/lib/papers/layout-math';

const panels: CompositePanelSlot[] = [
  { id: 'a', slotIndex: 0, letter: 'A', templateId: 'bar-chart', data: [{ x: 'g', y: 1 }], columnMappings: { x: 'x', y: 'y' }, styles: { colors: ['#111111'] } },
  { id: 'b', slotIndex: 1, letter: 'B', templateId: 'pedigree-tree', data: [{ individualId: 'I-1', sex: 'male', affected: true }], columnMappings: {}, styles: {} },
];

interface Changes { journalPreset?: string; shown?: CompositePanelSlot[]; paletteId?: string; panelLetterFontFamily?: 'serif' | 'sans' }

async function renderCanvas({ journalPreset = '', shown = panels, paletteId, panelLetterFontFamily = 'serif' }: Changes = {}) {
  const { container } = render(
    <CompositeCanvas
      layout={{ journalPreset, canvasWidth: 600, slots: computeCompositeLayout('1x2', 600, 300, 16), visiblePanels: shown, legend: null, lostSlots: [], waitingSlots: [], hiddenCount: 0 }}
      figure={createPaperFigure({ canvasHeight: 300, panelLetterFontFamily, panelLetterFormat: '(A)' })}
      paletteId={paletteId ?? null}
      actions={{ onAssign: () => {}, onOpenPanel: () => {}, onRemovePanel: () => {}, onSwapPanels: () => {} }}
    />
  );
  await waitFor(() => expect(container.querySelectorAll('svg[data-figure]')).toHaveLength(2), { timeout: 10000 });
  return container;
}

describe('exporting a figure with several panels', () => {
  it('exports the charts of all panels, not the toolbar icons', async () => {
    const container = await renderCanvas();
    const svg = assembleCompositeSvg(container, {
      totalWidth: 600, totalHeight: 300, slots: computeCompositeLayout('1x2', 600, 300, 16), panels,
    });
    expect(svg.querySelectorAll('.bar')).toHaveLength(1);
    expect(svg.outerHTML).toContain('I-1');
    expect(svg.outerHTML).not.toContain('lucide');
  });

  it('keeps every panel in its place, also when its chart uses other coordinates', async () => {
    const container = await renderCanvas();
    const slots = computeCompositeLayout('1x2', 600, 300, 16);
    const svg = assembleCompositeSvg(container, { totalWidth: 600, totalHeight: 300, slots, panels });
    const [first, second] = svg.querySelectorAll(':scope > g > svg');
    const onScreen = container.querySelectorAll('svg[data-figure]')[1];
    expect(first.getAttribute('width')).toBe(String(slots[0].width));
    expect(second.getAttribute('viewBox')).toBe(onScreen.getAttribute('viewBox'));
  });

  it('keeps the palette of a heatmap when the colors of the paper are made for separate groups', async () => {
    const heatmap: CompositePanelSlot = {
      id: 'h', slotIndex: 0, letter: 'A', templateId: 'heatmap', styles: { paletteId: 'viridis' },
      data: [{ gene: 'A', sample: 's1', value: 0 }, { gene: 'A', sample: 's2', value: 1 }], columnMappings: {},
    };
    const firstCell = async (paletteId: string) => {
      const container = await renderCanvas({ shown: [heatmap, panels[1]], paletteId });
      return container.querySelector('.cell')!.getAttribute('fill');
    };
    expect(await firstCell('okabe_ito')).toBe('rgb(68, 1, 84)');
    cleanup();
    expect(await firstCell('sequential_teal')).toBe('rgb(230, 244, 241)');
  });

  it('prints the texts and the letters of a panel in the size that the journal asks for', async () => {
    const sizes = async (journalPreset: string) => {
      const container = await renderCanvas({ journalPreset });
      const letter = [...container.querySelectorAll<HTMLElement>('[style*="font-size"]')].find(({ textContent }) => textContent === '(A)')!;
      const [, , units] = container.querySelector('svg[data-figure]')!.getAttribute('viewBox')!.split(' ').map(Number);
      cleanup();
      return { letter: parseFloat(letter.style.fontSize), units };
    };
    const [nature, ajhg] = [await sizes('nature_genetics'), await sizes('ajhg')];
    expect(ajhg.letter / nature.letter).toBeCloseTo(0.8 / 0.583);
    expect(nature.units / ajhg.units).toBeCloseTo(0.8 / 0.583);
  });

  it('gives all panels the colors of the paper', async () => {
    const container = await renderCanvas({ paletteId: 'okabe_ito' });
    expect(container.querySelector('.bar')!.getAttribute('fill')).not.toBe('#111111');
  });

  it.each(['serif', 'sans'] as const)('writes the panel letters in the same font as on the screen: %s', async (panelLetterFontFamily) => {
    const container = await renderCanvas({ panelLetterFontFamily });
    const svg = assembleCompositeSvg(container, {
      totalWidth: 600, totalHeight: 300, slots: computeCompositeLayout('1x2', 600, 300, 16), panels, panelLetterFontFamily,
    });
    const onScreen = [...container.querySelectorAll<HTMLElement>('[data-slot-index="0"] div')].find((node) => node.textContent === '(A)')!;
    const exported = [...svg.querySelectorAll('text')].find((node) => node.textContent === '(A)')!;
    const plain = (font: string) => font.replace(/["']/g, '');
    expect(plain(onScreen.style.fontFamily)).toBe(exported.getAttribute('font-family'));
  });
});
