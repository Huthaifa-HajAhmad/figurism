import { exportToPdf } from './pdf-exporter';
import { downloadBlob, exportSvgToPng } from './png-exporter';
import { toSvgFile } from './svg-file';

export interface FileOptions {
  format: 'png' | 'svg' | 'pdf';
  /** The name without its ending, for example "figure-1". */
  fileName?: string;
  dpi?: number;
}

/** Saves a chart as a file. PDF opens the print window of the browser. */
export async function saveFigureFile(svg: SVGSVGElement, fileName: string, { format, dpi = 300 }: FileOptions): Promise<void> {
  if (format === 'pdf') return exportToPdf(svg, fileName);
  if (format === 'png') return exportSvgToPng(svg, { fileName: `${fileName}.png`, dpi });
  downloadBlob(new Blob([toSvgFile(svg)], { type: 'image/svg+xml;charset=utf-8' }), `${fileName}.svg`);
}
