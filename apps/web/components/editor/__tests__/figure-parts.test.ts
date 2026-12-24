import { expect, it } from 'vitest';
import { findPart, findPartElement } from '../figure-parts';

const canvas = document.createElement('div');
canvas.innerHTML = `<svg data-figure="true"><g><g class="grid"><line id="grid"/></g><g class="x-axis"><text id="tick"/></g>
  <text class="axis-title" id="title"/><circle id="dot"/><line class="threshold" id="limit"/><text id="note"/></g></svg><p id="outside"/>`;
const press = (id: string) => findPart(canvas.querySelector(`#${id}`)!);

it('finds the settings of the part that the user pressed', () => {
  expect(press('tick')).toBe('axes');
  expect(press('title')).toBe('axes');
  expect(press('limit')).toBe('annotations');
  expect(press('dot')).toBe('marks');
});

it('ignores empty paper and things without settings', () => {
  expect(findPart(canvas.querySelector('svg')!)).toBeNull();
  expect(press('grid')).toBeNull();
  expect(press('note')).toBeNull();
  expect(press('outside')).toBeNull();
});

it('finds a place for the settings only where the part is drawn', () => {
  expect(findPartElement(canvas, 'axes')).toBe(canvas.querySelector('.x-axis'));
  expect(findPartElement(canvas, 'margins')).toBeNull();
});
