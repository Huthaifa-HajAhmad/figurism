import { readSize, toSvgFile } from './svg-file';
import { pxToMm } from '@/lib/charts/resolve-dimensions';

const escapeHtml = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** A page that holds only the figure, on paper of exactly the same size. */
export function buildPrintPage(svg: SVGSVGElement, title: string): string {
  const { width, height } = readSize(svg);
  return `<!DOCTYPE html>
<html>
  <head>
    <title>${escapeHtml(title)}</title>
    <style>
      @page { size: ${pxToMm(width)}mm ${pxToMm(height)}mm; margin: 0; }
      html, body { margin: 0; overflow: hidden; }
      svg { display: block; }
    </style>
  </head>
  <body>${toSvgFile(svg)}</body>
</html>`;
}

/**
 * Opens the print window of the browser, where the user chooses "Save as PDF".
 * The browser writes real vector shapes and includes the fonts, and the data stays on the user's computer.
 */
export function exportToPdf(svg: SVGSVGElement, title: string): void {
  const frame = document.createElement('iframe');
  frame.style.cssText = 'position:fixed;width:0;height:0;border:0';
  frame.srcdoc = buildPrintPage(svg, title);
  frame.onload = () => {
    const page = frame.contentWindow!;
    // The browser suggests the title of the main page as the file name.
    const pageTitle = document.title;
    document.title = title;
    page.onafterprint = () => {
      document.title = pageTitle;
      frame.remove();
    };
    page.focus();
    page.print();
  };
  document.body.appendChild(frame);
}
