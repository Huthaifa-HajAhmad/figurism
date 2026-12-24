import { exportToPdf } from './pdf-exporter';
import { encodePptx } from './pptx';
import { setPngDpi } from './png-dpi';
import { rasterize } from './rasterize';
import { readSize, toSvgFile } from './svg-file';
import { encodeTiff } from './tiff';

export type ExportFormat = 'png' | 'tiff' | 'svg' | 'pdf' | 'pptx';

const PPTX_TYPE = 'application/vnd.openxmlformats-officedocument.presentationml.presentation';

export interface FileOptions {
  format: ExportFormat;
  /** The name without its ending, for example "figure-1". */
  fileName?: string;
  dpi?: number;
}

export function downloadBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

async function toPng({ canvas }: CanvasRenderingContext2D, dpi: number): Promise<Uint8Array<ArrayBuffer>> {
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('The browser could not write the PNG file.');
  return setPngDpi(new Uint8Array(await blob.arrayBuffer()), dpi);
}

function toTiff(context: CanvasRenderingContext2D, dpi: number): Uint8Array<ArrayBuffer> {
  return encodeTiff(context.getImageData(0, 0, context.canvas.width, context.canvas.height), dpi);
}

/** What the user reads when an export failed. Only PDF and SVG files have no pixels. */
export function exportProblem(format: ExportFormat, dpi: number): string {
  const isLarge = dpi > 300 && format !== 'svg' && format !== 'pdf';
  return `The figure could not be exported. ${isLarge ? 'The picture may be too large for this browser, so try a lower resolution.' : 'Please try again.'}`;
}

/** Saves a chart as a file. PDF opens the print window of the browser. */
export async function saveFigureFile(svg: SVGSVGElement, fileName: string, { format, dpi = 300 }: FileOptions): Promise<void> {
  if (format === 'pdf') return exportToPdf(svg, fileName);
  if (format === 'svg') {
    return downloadBlob(new Blob([toSvgFile(svg)], { type: 'image/svg+xml;charset=utf-8' }), `${fileName}.svg`);
  }
  const picture = await rasterize(svg, dpi);
  if (format === 'pptx') {
    const slide = encodePptx({
      svg: toSvgFile(svg), png: await toPng(picture, dpi), size: readSize(svg), title: fileName, description: svg.getAttribute('aria-label') ?? fileName,
    });
    return downloadBlob(new Blob([slide], { type: PPTX_TYPE }), `${fileName}.pptx`);
  }
  const file = format === 'png' ? await toPng(picture, dpi) : toTiff(picture, dpi);
  downloadBlob(new Blob([file], { type: `image/${format}` }), `${fileName}.${format}`);
}
