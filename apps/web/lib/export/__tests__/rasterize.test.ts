import { afterEach, expect, it, vi } from 'vitest';
import { rasterize } from '../rasterize';

afterEach(() => vi.restoreAllMocks());

it('stops when the canvas is too large, because some browsers then save an empty picture', async () => {
  // Safari gives a context for a canvas that is too large, but draws nothing on it.
  const context = { fillRect: vi.fn(), getImageData: () => ({ data: [0, 0, 0, 0] }) };
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(context as unknown as null);
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('width', '700');
  svg.setAttribute('height', '400');
  await expect(rasterize(svg, 1000)).rejects.toThrow('too large');
});
