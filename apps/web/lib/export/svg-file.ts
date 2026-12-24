import { pxToMm } from '@/lib/charts/resolve-dimensions';

/** Finds the chart inside a page area. Buttons in that area have icons, and icons are SVG images too. */
export function findChartSvg(container: ParentNode): SVGSVGElement | null {
  return container.querySelector<SVGSVGElement>('svg[data-figure]');
}

/** Reads the size of a chart in pixels. */
export function readSize(svg: SVGSVGElement): { width: number; height: number } {
  return { width: Number(svg.getAttribute('width')), height: Number(svg.getAttribute('height')) };
}

/** Turns a chart on the page into the text of an SVG file with its printed size. */
export function toSvgFile(svg: SVGSVGElement): string {
  const { width, height } = readSize(svg);
  const file = svg.cloneNode(true) as SVGSVGElement;
  // Classes and styles of the web page (shadow, rounded border) do not belong to the figure.
  file.removeAttribute('class');
  file.removeAttribute('style');
  file.setAttribute('width', `${pxToMm(width)}mm`);
  file.setAttribute('height', `${pxToMm(height)}mm`);
  // The axes use "currentColor", which means black in a file. PowerPoint leaves out lines with this name.
  for (const name of ['stroke', 'fill']) {
    for (const shape of file.querySelectorAll(`[${name}="currentColor"]`)) shape.setAttribute(name, '#000000');
  }
  return new XMLSerializer().serializeToString(file);
}

/** Turns a title into a file name that is safe on every computer. Letters of all languages are kept. */
export function toFileName(title: string): string {
  return title.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '') || 'figure';
}
