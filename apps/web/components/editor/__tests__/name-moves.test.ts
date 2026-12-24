import { expect, it } from 'vitest';
import type { FigureAnnotation } from '@/lib/figures/types';
import { moveNames } from '../name-moves';
import type { Figure } from '../useFigureHistory';

const pin = { id: 'p1', type: 'callout', featureId: 'TP53', dx: 40, dy: -30 } as FigureAnnotation;
const figure = { styles: { nameOffsets: { MYC: [1, 2] }, showGrid: true }, annotations: [pin, { ...pin, id: 'p2' }] } as unknown as Figure;

it('keeps the place of a name that the chart wrote, and leaves the other names alone', () => {
  expect(moveNames(figure, [{ owner: { name: 'EGFR' }, offset: [30, -12], width: 30 }])).toEqual({
    styles: { showGrid: true, nameOffsets: { MYC: [1, 2], EGFR: [30, -12] } },
  });
});

it('puts the text of a pin where the user wants it, on both sides of the point', () => {
  // The text of a pin starts 5 pixels behind the end of its line, and its width is 20.
  const place = (x: number) => (moveNames(figure, [{ owner: { pin: 'p1' }, offset: [x, -20], width: 20 }]).annotations as { dx: number; dy: number }[]);
  expect(place(55)[0]).toMatchObject({ dx: 40, dy: -23.5 });
  expect(place(-55)[0]).toMatchObject({ dx: -40 });
  expect(place(55)[1]).toMatchObject({ dx: 40, dy: -30 });
});
