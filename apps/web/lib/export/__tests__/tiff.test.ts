import { describe, expect, it } from 'vitest';
import { compressLzw } from '../lzw';
import { encodeTiff } from '../tiff';

/** Reads codes of 9 bits, the size that LZW starts with. */
function readNineBitCodes(bytes: Uint8Array, count: number): number[] {
  const bits = [...bytes].map((byte) => byte.toString(2).padStart(8, '0')).join('');
  return Array.from({ length: count }, (_, i) => parseInt(bits.slice(i * 9, (i + 1) * 9), 2));
}

/** A second, slow implementation that follows the decoder in the TIFF 6.0 specification. */
function decompressLzw(bytes: Uint8Array): number[] {
  const bits = [...bytes].map((byte) => byte.toString(2).padStart(8, '0')).join('');
  const output: number[] = [];
  let table: number[][] = [];
  let previous: number[] | null = null;
  for (let position = 0, width = 9; ; ) {
    const code = parseInt(bits.slice(position, position + width), 2);
    position += width;
    if (code === 257) return output;
    if (code === 256) {
      table = Array.from({ length: 258 }, (_, i) => [i]);
      previous = null;
      width = 9;
      continue;
    }
    const entry: number[] = table[code] ?? [...previous!, previous![0]];
    if (previous) table.push([...previous, entry[0]]);
    output.push(...entry);
    previous = entry;
    width = table.length >= 2047 ? 12 : table.length >= 1023 ? 11 : table.length >= 511 ? 10 : 9;
  }
}

describe('the LZW compression of TIFF files', () => {
  it('gives the codes of the example in the TIFF 6.0 specification', () => {
    const compressed = compressLzw(Uint8Array.from([7, 7, 7, 8, 8, 7, 7, 6, 6]));
    expect(readNineBitCodes(compressed, 9)).toEqual([256, 7, 258, 8, 8, 258, 6, 6, 257]);
  });

  it.each([0, 1, 252, 253, 254, 255, 764, 765, 766, 1788, 1789, 1790, 3835, 3836, 3837, 20000])(
    'can be read back when there are %i bytes without repetition',
    (length) => {
      const data = Uint8Array.from({ length }, (_, i) => (i * i * 31 + (i >> 3) * 17) % 251);
      expect(decompressLzw(compressLzw(data))).toEqual([...data]);
    }
  );

  it('makes a white area very small', () => {
    expect(compressLzw(new Uint8Array(300_000).fill(255)).length).toBeLessThan(3000);
  });
});

describe('a TIFF file', () => {
  // Two pixels: red and blue. The fourth number of a pixel is its opacity.
  const file = encodeTiff({ width: 2, height: 1, data: Uint8ClampedArray.from([255, 0, 0, 255, 0, 0, 255, 255]) }, 300);
  const view = new DataView(file.buffer);
  const tags = new Map(
    Array.from({ length: view.getUint16(8, true) }, (_, i) => {
      const start = 10 + i * 12;
      const isShort = view.getUint16(start + 2, true) === 3 && view.getUint32(start + 4, true) === 1;
      return [view.getUint16(start, true), isShort ? view.getUint16(start + 8, true) : view.getUint32(start + 8, true)];
    })
  );

  it('starts with the mark of a TIFF file and lists its tags in rising order', () => {
    expect([...file.slice(0, 4)]).toEqual([0x49, 0x49, 42, 0]);
    expect([...tags.keys()]).toEqual([...tags.keys()].sort((a, b) => a - b));
  });

  it('stores the size and 300 pixels for each inch', () => {
    expect([tags.get(256), tags.get(257)]).toEqual([2, 1]);
    for (const resolution of [282, 283]) {
      const at = tags.get(resolution)!;
      expect(view.getUint32(at, true) / view.getUint32(at + 4, true)).toBe(300);
    }
    expect(tags.get(296)).toBe(2);
  });

  it('stores red, green and blue without the opacity', () => {
    const start = tags.get(273)!;
    expect(tags.get(277)).toBe(3);
    expect(decompressLzw(file.slice(start, start + tags.get(279)!))).toEqual([255, 0, 0, 0, 0, 255]);
  });
});
