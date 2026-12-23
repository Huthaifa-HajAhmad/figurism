import { describe, expect, it } from 'vitest';
import { setPngDpi } from '../png-dpi';

/** The smallest valid PNG: one pixel. */
const PNG = Uint8Array.from(
  atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='),
  (char) => char.charCodeAt(0)
);

describe('setPngDpi', () => {
  it('stores the resolution directly after the image header', () => {
    const result = setPngDpi(PNG, 300);
    const view = new DataView(result.buffer);
    expect(result.length).toBe(PNG.length + 21);
    expect(String.fromCharCode(...result.slice(37, 41))).toBe('pHYs');
    // PNG files count in pixels for each metre: 300 / 0.0254 = 11811.
    expect(view.getUint32(41)).toBe(11811);
    expect(view.getUint32(45)).toBe(11811);
    expect(result[49]).toBe(1);
  });

  it('writes the check number that PNG readers require', () => {
    const view = new DataView(setPngDpi(PNG, 300).buffer);
    // Reference value: Python, zlib.crc32(b"pHYs" + struct.pack(">IIB", 11811, 11811, 1)).
    expect(view.getUint32(50)).toBe(0x78a53f76);
  });
});
