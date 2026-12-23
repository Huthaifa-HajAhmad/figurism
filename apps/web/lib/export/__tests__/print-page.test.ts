import { describe, expect, it } from 'vitest';
import { buildPrintPage } from '../pdf-exporter';

describe('buildPrintPage', () => {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('width', '192');
  svg.setAttribute('height', '96');

  it('makes the paper exactly as large as the figure', () => {
    expect(buildPrintPage(svg, 'Figure 1', '')).toContain('size: 50.8mm 25.4mm');
  });

  it('shows a title with HTML characters as text and does not run it', () => {
    const page = buildPrintPage(svg, '</title><script>alert(1)</script>', '');
    expect(page).not.toContain('<script>');
  });

  it('brings the fonts of the figure, because it cannot use those of the main page', () => {
    expect(buildPrintPage(svg, 'Figure 1', '@font-face { font-family: "DM Sans"; }')).toContain('@font-face { font-family: "DM Sans"; }');
  });
});
