import { saveFigureFile, type FileOptions } from './save-figure';
import { findChartSvg } from './svg-file';
import { BODY_FONT, TITLE_FONT } from '@/lib/charts/fonts';
import { SlotLayoutBox, formatPanelLetter } from '@/components/composer/layout-math';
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
    panelLetterFontSize = 14,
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

  const descriptions: string[] = [];

  // Iterate slots and append child panel SVGs
  slots.forEach((slotBox) => {
    const panel = panels.find((p) => p.slotIndex === slotBox.slotIndex);
    if (!panel) return;

    const slotEl = containerEl.querySelector(`[data-slot-index="${slotBox.slotIndex}"]`);
    const childSvg = slotEl && findChartSvg(slotEl);
    if (!childSvg) return;

    const description = childSvg.getAttribute('aria-label');
    if (description) descriptions.push(`${panel.letter || slotBox.defaultLetter}: ${description}`);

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
    letterElement.setAttribute('font-family', panelLetterFontFamily === 'serif' ? TITLE_FONT : BODY_FONT);
    letterElement.setAttribute('font-size', String(panelLetterFontSize));
    letterElement.setAttribute('font-weight', 'bold');
    letterElement.setAttribute('fill', '#000000');
    letterElement.textContent = letterText;

    panelGroup.appendChild(letterElement);
    compositeSvg.appendChild(panelGroup);
  });

  const legend = containerEl.querySelector('svg[data-shared-legend]');
  if (legend) {
    const copy = legend.cloneNode(true) as SVGSVGElement;
    copy.removeAttribute('class');
    copy.setAttribute('y', String(totalHeight - Number(legend.getAttribute('height'))));
    compositeSvg.appendChild(copy);
  }

  if (descriptions.length > 0) compositeSvg.setAttribute('aria-label', descriptions.join(' '));
  return compositeSvg;
}

export async function exportCompositeFigure(
  containerEl: HTMLElement,
  options: AssembleCompositeSvgOptions & FileOptions
): Promise<void> {
  await saveFigureFile(assembleCompositeSvg(containerEl, options), options.fileName ?? 'composite_figure', options);
}
