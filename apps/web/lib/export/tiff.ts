import { compressLzw } from './lzw';

const SHORT = 3;
const LONG = 4;
const RATIONAL = 5;

const HEADER_SIZE = 8;
const TAG_SIZE = 12;
const TAG_COUNT = 12;
/** The values that do not fit into a tag stand behind the list of tags. */
const BITS_OFFSET = HEADER_SIZE + 2 + TAG_COUNT * TAG_SIZE + 4;
const RESOLUTION_OFFSET = BITS_OFFSET + 6;
const PIXELS_OFFSET = RESOLUTION_OFFSET + 8;

function removeOpacity(rgba: Uint8ClampedArray): Uint8Array {
  const rgb = new Uint8Array((rgba.length / 4) * 3);
  for (let from = 0, to = 0; from < rgba.length; from += 4) {
    rgb[to++] = rgba[from];
    rgb[to++] = rgba[from + 1];
    rgb[to++] = rgba[from + 2];
  }
  return rgb;
}

/**
 * Writes pixels as a TIFF file (version 6.0, RGB colours, LZW compression) with its printed resolution.
 * The picture must have no transparent parts, because the file does not store the opacity.
 */
export function encodeTiff({ width, height, data }: Pick<ImageData, 'width' | 'height' | 'data'>, dpi: number): Uint8Array<ArrayBuffer> {
  const pixels = compressLzw(removeOpacity(data));
  // Each tag: number, type, how many values, and the value or the place where it stands.
  const tags = [
    [256, LONG, 1, width],
    [257, LONG, 1, height],
    [258, SHORT, 3, BITS_OFFSET],
    [259, SHORT, 1, 5], // LZW compression
    [262, SHORT, 1, 2], // The colours are red, green and blue.
    [273, LONG, 1, PIXELS_OFFSET],
    [277, SHORT, 1, 3], // Three numbers for each pixel
    [278, LONG, 1, height], // All rows stand in one block.
    [279, LONG, 1, pixels.length],
    [282, RATIONAL, 1, RESOLUTION_OFFSET],
    [283, RATIONAL, 1, RESOLUTION_OFFSET],
    [296, SHORT, 1, 2], // The resolution counts for each inch.
  ];

  const file = new Uint8Array(PIXELS_OFFSET + pixels.length);
  const view = new DataView(file.buffer);
  file.set([0x49, 0x49, 42]); // "II": the smallest byte of a number comes first. 42 marks a TIFF file.
  view.setUint32(4, HEADER_SIZE, true);
  view.setUint16(HEADER_SIZE, TAG_COUNT, true);
  tags.forEach(([tag, type, count, value], index) => {
    const start = HEADER_SIZE + 2 + index * TAG_SIZE;
    view.setUint16(start, tag, true);
    view.setUint16(start + 2, type, true);
    view.setUint32(start + 4, count, true);
    view.setUint32(start + 8, value, true);
  });
  [8, 8, 8].forEach((bits, index) => view.setUint16(BITS_OFFSET + index * 2, bits, true));
  view.setUint32(RESOLUTION_OFFSET, dpi, true);
  view.setUint32(RESOLUTION_OFFSET + 4, 1, true);
  file.set(pixels, PIXELS_OFFSET);
  return file;
}
