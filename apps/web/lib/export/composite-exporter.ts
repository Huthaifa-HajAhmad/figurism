import { saveFigureFile, type FileOptions } from './save-figure';
import { findChartSvg } from './svg-file';
import { SlotLayoutBox, formatPanelLetter } from '@/components/composer/layout-math';
import { QuadCalculatedLayout } from '@/components/composer/quad-layout-math';
import { CompositePanelSlot, PanelLetterFormat } from '@/lib/figures/types';

export interface AssembleCompositeSvgOptions {
  totalWidth: number;
  totalHeight: number;
  slots: SlotLayoutBox[];
  panels: CompositePanelSlot[];
  panelLetterFormat?: PanelLetterFormat;
  panelLetterFontSize?: number;
  panelLetterFontFamily?: 'serif' | 'sans';
}

export function assembleCompositeSvg(
  containerEl: HTMLElement,
  options: AssembleCompositeSvgOptions
): SVGSVGElement {
  const { 
    totalWidth, 
    totalHeight, 
    slots, 
    panels, 
    panelLetterFormat = '(A)',
    panelLetterFontSize = 18,
    panelLetterFontFamily = 'serif',
  } = options;

  const compositeSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  compositeSvg.setAttribute('width', String(totalWidth));
  compositeSvg.setAttribute('height', String(totalHeight));
  compositeSvg.setAttribute('viewBox', `0 0 ${totalWidth} ${totalHeight}`);
  compositeSvg.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  compositeSvg.style.backgroundColor = '#FFFFFF';

  // Background white rect for publication clean print
  const bgRect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
  bgRect.setAttribute('width', '100%');
  bgRect.setAttribute('height', '100%');
  bgRect.setAttribute('fill', '#FFFFFF');
  compositeSvg.appendChild(bgRect);

  // Iterate slots and append child panel SVGs
  slots.forEach((slotBox) => {
    const panel = panels.find((p) => p.slotIndex === slotBox.slotIndex);
    if (!panel) return;

    const slotEl = containerEl.querySelector(`[data-slot-index="${slotBox.slotIndex}"]`);
    const childSvg = slotEl && findChartSvg(slotEl);
    if (!childSvg) return;

    // Create a group for this panel
    const panelGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    panelGroup.setAttribute('transform', `translate(${slotBox.x}, ${slotBox.y})`);
    panelGroup.setAttribute('class', `figurism-panel-${slotBox.defaultLetter.toLowerCase()}`);

    // The chart keeps its own coordinate system (viewBox). It is also cut at the border of its panel.
    const chart = childSvg.cloneNode(true) as SVGSVGElement;
    chart.removeAttribute('class');
    chart.removeAttribute('style');
    chart.setAttribute('width', String(slotBox.width));
    chart.setAttribute('height', String(slotBox.height));
    panelGroup.appendChild(chart);

    // Append standard high-impact panel lettering e.g. "(A)"
    const letterText = formatPanelLetter(
      panel.letter || slotBox.defaultLetter,
      panelLetterFormat
    );

    const letterElement = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    letterElement.setAttribute('x', '14');
    letterElement.setAttribute('y', '24');
    letterElement.setAttribute(
      'font-family',
      panelLetterFontFamily === 'serif' ? 'DM Serif Display, Georgia, serif' : 'Inter, -apple-system, sans-serif'
    );
    letterElement.setAttribute('font-size', String(panelLetterFontSize));
    letterElement.setAttribute('font-weight', 'bold');
    letterElement.setAttribute('fill', '#000000');
    letterElement.textContent = letterText;

    panelGroup.appendChild(letterElement);
    compositeSvg.appendChild(panelGroup);
  });

  return compositeSvg;
}

export async function exportCompositeFigure(
  containerEl: HTMLElement,
  options: AssembleCompositeSvgOptions & FileOptions
): Promise<void> {
  await saveFigureFile(assembleCompositeSvg(containerEl, options), options.fileName ?? 'composite_figure', options);
}

export interface AssembleQuadSvgOptions {
  totalWidth: number;
  totalHeight: number;
  layout: QuadCalculatedLayout;
  title?: string;
}

export function assembleQuadCompositeSvg(
  containerEl: HTMLElement,
  options: AssembleQuadSvgOptions
): SVGSVGElement {
  const { totalWidth, totalHeight, layout, title } = options;

  const compositeSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  compositeSvg.setAttribute('width', String(totalWidth));
  compositeSvg.setAttribute('height', String(totalHeight));
  compositeSvg.setAttribute('viewBox', `0 0 ${totalWidth} ${totalHeight}`);
  compositeSvg.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  compositeSvg.style.backgroundColor = '#FFFFFF';

  // White publication background
  const bgRect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
  bgRect.setAttribute('width', '100%');
  bgRect.setAttribute('height', '100%');
  bgRect.setAttribute('fill', '#FFFFFF');
  compositeSvg.appendChild(bgRect);

  // Figure title
  if (title) {
    const titleEl = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    titleEl.setAttribute('x', '16');
    titleEl.setAttribute('y', '20');
    titleEl.setAttribute('font-family', 'DM Serif Display, Georgia, serif');
    titleEl.setAttribute('font-size', '14');
    titleEl.setAttribute('font-weight', 'bold');
    titleEl.setAttribute('fill', '#111827');
    titleEl.textContent = title;
    compositeSvg.appendChild(titleEl);
  }

  // Iterate over all 5 positions in Quad layout
  const positions: Array<'center' | 'top' | 'bottom' | 'left' | 'right'> = [
    'center',
    'top',
    'bottom',
    'left',
    'right',
  ];

  positions.forEach((pos) => {
    const box = layout[pos];
    if (!box || !box.visible) return;

    const trackEl = containerEl.querySelector(`[data-quad-position="${pos}"]`) as HTMLElement;
    if (!trackEl) return;

    const childSvg = trackEl.querySelector('svg');
    if (!childSvg) return;

    const group = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    group.setAttribute('transform', `translate(${box.x}, ${box.y})`);
    group.setAttribute('class', `figurism-quad-${pos}`);

    Array.from(childSvg.childNodes).forEach((node) => {
      group.appendChild(node.cloneNode(true));
    });

    compositeSvg.appendChild(group);
  });

  return compositeSvg;
}

export async function exportQuadCompositeFigure(
  containerEl: HTMLElement,
  options: AssembleQuadSvgOptions & FileOptions
): Promise<void> {
  await saveFigureFile(assembleQuadCompositeSvg(containerEl, options), options.fileName ?? 'quad_figure', options);
}
