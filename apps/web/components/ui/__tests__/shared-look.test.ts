import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/** The parts of the interface. Charts are not here: a figure has its own colours and fonts. */
const FOLDERS = ['app', 'components'];
const IS_PAGE_CODE = /\.tsx?$/;
const IS_NOT_INTERFACE = /__tests__|components[\\/]charts/;

const files = FOLDERS.flatMap((folder) =>
  readdirSync(folder, { recursive: true, encoding: 'utf8' }).map((name) => join(folder, name))
).filter((path) => IS_PAGE_CODE.test(path) && !IS_NOT_INTERFACE.test(path));

function findLines(pattern: RegExp): string[] {
  return files.flatMap((path) =>
    readFileSync(path, 'utf8').split('\n').flatMap((line, index) => (pattern.test(line) ? [`${path}:${index + 1} ${line.trim()}`] : []))
  );
}

describe('the interface', () => {
  it('takes its colours from the theme, so that one place changes all pages', () => {
    const fixedColour = /-\[#[0-9a-f]+\]|\b(bg|text|border|ring|divide|from|to|via|accent)-(white|black|gray|neutral|slate|zinc|stone|red|rose|pink|yellow|amber|orange|lime|green|emerald|teal|cyan|sky-\d+|blue|indigo|violet|purple|fuchsia)\b/i;
    expect(findLines(fixedColour)).toEqual([]);
  });

  it('does not ask for a half-transparent theme colour, because Tailwind cannot calculate one', () => {
    expect(findLines(/\b(bg|text|border|ring|divide)-(desk|canvas|surface|border|text|accent|warning|error|success|sky|butter|coral|lilac)[a-z-]*\/\d+/)).toEqual([]);
  });

  it('uses one font for text and one for data', () => {
    expect(findLines(/(?<!--)\bfont-(serif|sans|display|body|data)\b/)).toEqual([]);
  });

  it('uses line icons instead of emoji and arrows made of text', () => {
    expect(findLines(/[\p{Extended_Pictographic}\u2190-\u21ff\u25a0-\u25ff\u2715]/u)).toEqual([]);
  });
});
