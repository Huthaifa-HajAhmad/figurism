import { exportSvgToPng, exportSvgToString, downloadBlob } from './png-exporter';
import { SlotLayoutBox, formatPanelLetter } from '@/components/composer/layout-math';
import { QuadCalculatedLayout } from '@/components/composer/quad-layout-math';
import { CompositePanelSlot, PanelLetterFormat } from '@/lib/figures/types';
import { COLOR_PALETTES } from '@/lib/color/palettes';

export interface AssembleCompositeSvgOptions {
  totalWidth: number;
  totalHeight: number;
  slots: SlotLayoutBox[];
  panels: CompositePanelSlot[];
  panelLetterFormat?: PanelLetterFormat;
  panelLetterFontSize?: number;
  panelLetterFontFamily?: 'serif' | 'sans';
  figureTitle?: string;
  legendPosition?: 'none' | 'top' | 'bottom' | 'right';
  sharedPaletteId?: string;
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
    legendPosition = 'none',
    sharedPaletteId = 'okabe_ito',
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

  // Optional Shared Legend at top
  const activePalette = COLOR_PALETTES.find((p) => p.id === sharedPaletteId) || COLOR_PALETTES[0];
  if (legendPosition === 'top') {
    const legendGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    legendGroup.setAttribute('transform', `translate(${totalWidth / 2 - 120}, 20)`);
    
    activePalette.colors.slice(0, 4).forEach((color, idx) => {
      const itemG = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      itemG.setAttribute('transform', `translate(${idx * 70}, 0)`);
      
      const circ = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      circ.setAttribute('r', '5');
      circ.setAttribute('cx', '0');
      circ.setAttribute('cy', '0');
      circ.setAttribute('fill', color);
      itemG.appendChild(circ);

      const label = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      label.setAttribute('x', '10');
      label.setAttribute('y', '4');
      label.setAttribute('font-size', '10');
      label.setAttribute('font-family', 'sans-serif');
      label.setAttribute('fill', '#374151');
      label.textContent = `Grp ${String.fromCharCode(65 + idx)}`;
      itemG.appendChild(label);

      legendGroup.appendChild(itemG);
    });
    compositeSvg.appendChild(legendGroup);
  }

  // Iterate slots and append child panel SVGs
  slots.forEach((slotBox) => {
    const panel = panels.find((p) => p.slotIndex === slotBox.slotIndex);
    if (!panel) return;

    // Locate the rendered SVG inside this slot
    const slotEl = containerEl.querySelector(`[data-slot-index="${slotBox.slotIndex}"]`) as HTMLElement 
      || containerEl.children[slotBox.slotIndex] as HTMLElement;
    if (!slotEl) return;

    const childSvg = slotEl.querySelector('svg');
    if (!childSvg) return;

    // Create a group for this panel
    const panelGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    panelGroup.setAttribute('transform', `translate(${slotBox.x}, ${slotBox.y})`);
    panelGroup.setAttribute('class', `figurism-panel-${slotBox.defaultLetter.toLowerCase()}`);

    // Clone and append inner contents of the child chart SVG
    Array.from(childSvg.childNodes).forEach((node) => {
      panelGroup.appendChild(node.cloneNode(true));
    });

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
  options: AssembleCompositeSvgOptions & { format: 'png' | 'svg' | 'pdf'; fileName?: string; dpi?: number }
): Promise<void> {
  const { format = 'png', fileName = 'composite_figure', dpi = 300 } = options;
  const compositeSvg = assembleCompositeSvg(containerEl, options);

  if (format === 'svg') {
    const svgStr = exportSvgToString(compositeSvg);
    const blob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
    downloadBlob(blob, `${fileName}.svg`);
    return;
  }

  if (format === 'pdf') {
    // Clean vector print-to-PDF trigger via print frame
    const svgStr = exportSvgToString(compositeSvg);
    const printWindow = window.open('', '_blank');
    if (printWindow) {
      printWindow.document.write(`
        <!DOCTYPE html>
        <html>
          <head>
            <title>${fileName}</title>
            <style>
              @page { size: auto; margin: 0mm; }
              body { margin: 0; display: flex; align-items: center; justify-content: center; height: 100vh; background: #fff; }
              svg { max-width: 100%; height: auto; }
            </style>
          </head>
          <body>
            ${svgStr}
            <script>
              window.onload = function() {
                window.print();
                setTimeout(() => window.close(), 1000);
              };
            </script>
          </body>
        </html>
      `);
      printWindow.document.close();
      return;
    }
  }

  // PNG at specified DPI (300 or 600)
  await exportSvgToPng(compositeSvg, {
    fileName: `${fileName}.png`,
    dpi,
  });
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
  options: AssembleQuadSvgOptions & { format: 'png' | 'svg' | 'pdf'; fileName?: string; dpi?: number }
): Promise<void> {
  const { format = 'png', fileName = 'quad_figure', dpi = 300 } = options;
  const compositeSvg = assembleQuadCompositeSvg(containerEl, options);

  if (format === 'svg') {
    const svgStr = exportSvgToString(compositeSvg);
    const blob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
    downloadBlob(blob, `${fileName}.svg`);
    return;
  }

  if (format === 'pdf') {
    const svgStr = exportSvgToString(compositeSvg);
    const printWindow = window.open('', '_blank');
    if (printWindow) {
      printWindow.document.write(`
        <!DOCTYPE html>
        <html>
          <head>
            <title>${fileName}</title>
            <style>
              @page { size: auto; margin: 0mm; }
              body { margin: 0; display: flex; align-items: center; justify-content: center; height: 100vh; background: #fff; }
              svg { max-width: 100%; height: auto; }
            </style>
          </head>
          <body>
            ${svgStr}
            <script>
              window.onload = function() {
                window.print();
                setTimeout(() => window.close(), 1000);
              };
            </script>
          </body>
        </html>
      `);
      printWindow.document.close();
      return;
    }
  }

  await exportSvgToPng(compositeSvg, {
    fileName: `${fileName}.png`,
    dpi,
  });
}

