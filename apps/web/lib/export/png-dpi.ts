/** A PNG file starts with 8 fixed bytes and the 25-byte "IHDR" block. The resolution belongs after them. */
const END_OF_HEADER = 33;

/** CRC-32, the check number that PNG requires after every block. */
function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) crc = crc & 1 ? (crc >>> 1) ^ 0xedb88320 : crc >>> 1;
  }
  return (crc ^ 0xffffffff) >>> 0;
}

/**
 * Writes the resolution into a PNG file (the "pHYs" block). Without it, programs assume 72 or 96 DPI,
 * show the figure too large, and journals may reject it as "low resolution".
 */
export function setPngDpi(png: Uint8Array, dpi: number): Uint8Array<ArrayBuffer> {
  const pixelsPerMetre = Math.round(dpi / 0.0254);
  const block = new Uint8Array(21);
  const view = new DataView(block.buffer);
  view.setUint32(0, 9);
  block.set([0x70, 0x48, 0x59, 0x73], 4); // "pHYs"
  view.setUint32(8, pixelsPerMetre);
  view.setUint32(12, pixelsPerMetre);
  block[16] = 1; // The unit is the metre.
  view.setUint32(17, crc32(block.subarray(4, 17)));

  const result = new Uint8Array(png.length + block.length);
  result.set(png.subarray(0, END_OF_HEADER));
  result.set(block, END_OF_HEADER);
  result.set(png.subarray(END_OF_HEADER), END_OF_HEADER + block.length);
  return result;
}
