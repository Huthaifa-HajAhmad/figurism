import { strToU8, zipSync } from 'fflate';

/** Word and PowerPoint files are ZIP files with XML parts ("Office Open XML"). These pieces are the same in both. */
export const OFFICE = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
export const PACKAGE = 'http://schemas.openxmlformats.org/package/2006';
export const TYPE = 'application/vnd.openxmlformats-officedocument';
export const HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';

/** Characters that XML does not allow at all are removed, the others are written in their safe form. */
export const escapeXml = (text: string) =>
  text.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export const relations = (list: [type: string, target: string][]) =>
  `${HEAD}<Relationships xmlns="${PACKAGE}/relationships">${list
    .map(([type, target], i) => `<Relationship Id="rId${i + 1}" Type="${OFFICE}/${type}" Target="${target}"/>`)
    .join('')}</Relationships>`;

/** Packs the parts into one file. Pictures are compressed already, so they are stored as they are. */
export function zipParts(parts: Record<string, string>, pictures: Record<string, Uint8Array> = {}): Uint8Array<ArrayBuffer> {
  const texts = Object.fromEntries(Object.entries(parts).map(([path, text]) => [path, strToU8(text)]));
  const stored = Object.fromEntries(Object.entries(pictures).map(([path, bytes]): [string, [Uint8Array, { level: 0 }]] => [path, [bytes, { level: 0 }]]));
  return zipSync({ ...texts, ...stored }) as Uint8Array<ArrayBuffer>;
}
