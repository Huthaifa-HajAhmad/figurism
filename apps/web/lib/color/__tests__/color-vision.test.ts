import { expect, it } from 'vitest';
import { COLOR_VISIONS, VISION_MATRICES } from '../color-vision';

const see = (vision: keyof typeof VISION_MATRICES, color: number[]) => VISION_MATRICES[vision].map((row) => row.reduce((sum, part, i) => sum + part * color[i], 0));

it.each(COLOR_VISIONS)('keeps white and gray as they are: $value', ({ value }) => {
  for (const light of [1, 0.4]) for (const part of see(value, [light, light, light])) expect(part).toBeCloseTo(light, 5);
});

it('makes red and green more alike without red or green cones, but not without blue cones', () => {
  const distance = (vision: keyof typeof VISION_MATRICES) => {
    // Red and green of the same brightness.
    const [red, green] = [[0.8, 0, 0], [0, 0.8 * (0.2126 / 0.7152), 0]].map((color) => see(vision, color));
    return Math.hypot(...red.map((part, i) => part - green[i]));
  };
  expect(distance('deuteranopia')).toBeLessThan(0.5 * distance('tritanopia'));
  expect(distance('protanopia')).toBeLessThan(0.5 * distance('tritanopia'));
});
