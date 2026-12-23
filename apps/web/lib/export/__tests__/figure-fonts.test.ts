import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { readFigureFonts } from '../figure-fonts';

const CSS = `
  @font-face { font-family: "DM Sans"; src: url("/media/latin.woff2") format("woff2"); unicode-range: U+0-FF, U+2212; }
  @font-face { font-family: "DM Sans"; src: url("/media/extended.woff2") format("woff2"); unicode-range: U+100-2BA; }
  @font-face { font-family: "DM Serif Display"; src: url("/media/title.woff2") format("woff2"); unicode-range: u+00??; }
  @font-face { font-family: "DM Sans Fallback"; src: local("Arial"); }
  .other { color: red; }
`;

const figure = (fontFamily: string, text: string) => {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.innerHTML = `<text font-family="${fontFamily}">${text}</text>`;
  return svg;
};

const loaded = () => vi.mocked(fetch).mock.calls.map(([url]) => new URL(String(url)).pathname);

beforeEach(() => {
  document.head.innerHTML = `<style>${CSS}</style>`;
  vi.stubGlobal('fetch', vi.fn(async () => ({ blob: async () => new Blob(['font'], { type: 'font/woff2' }) })));
});
afterEach(() => {
  document.head.innerHTML = '';
  vi.unstubAllGlobals();
});

describe('the fonts that an exported picture carries', () => {
  it('contains the file of the font that the figure uses, and no other one', async () => {
    const css = await readFigureFonts(figure('DM Sans, sans-serif', 'Dose −2'));
    expect(loaded()).toEqual(['/media/latin.woff2']);
    expect(css).toContain('font-family: "DM Sans"');
    expect(css).toMatch(/url\("data:[^"]*;base64,Zm9udA=="\)/); // "font" in base64
    expect(css).not.toContain('/media/');
  });

  it('takes a second file only for letters that need it', async () => {
    await readFigureFonts(figure('DM Sans, sans-serif', 'Dawka ł'));
    expect(loaded()).toEqual(['/media/latin.woff2', '/media/extended.woff2']);
  });

  it('understands a range that is written with question marks', async () => {
    await readFigureFonts(figure('DM Serif Display, serif', 'Title'));
    expect(loaded()).toEqual(['/media/title.woff2']);
  });

  it('is empty when the figure uses only fonts of the computer', async () => {
    expect(await readFigureFonts(figure('Arial', 'Title'))).toBe('');
    expect(loaded()).toEqual([]);
  });
});
