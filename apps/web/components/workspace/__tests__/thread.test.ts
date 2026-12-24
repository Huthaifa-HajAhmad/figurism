import { afterEach, expect, it } from 'vitest';
import { findVisibleBox } from '../thread';

afterEach(() => document.body.replaceChildren());

/** jsdom has no layout, so the boxes are given. */
function place(element: HTMLElement, box: DOMRect) {
  element.getBoundingClientRect = () => box;
  return element;
}

function createMark(box: DOMRect) {
  const area = place(document.createElement('div'), new DOMRect(0, 0, 100, 100));
  area.setAttribute('data-scroll', '');
  const mark = place(document.createElement('i'), box);
  area.append(mark);
  document.body.append(area);
  return mark;
}

it('gives a line no end at a mark that is scrolled away or was replaced', () => {
  expect(findVisibleBox(createMark(new DOMRect(10, 10, 8, 8)))).toMatchObject({ left: 10, top: 10 });
  expect(findVisibleBox(createMark(new DOMRect(10, 120, 8, 8)))).toBeNull();
  const replaced = createMark(new DOMRect(10, 10, 8, 8));
  replaced.remove();
  expect(findVisibleBox(replaced)).toBeNull();
  expect(findVisibleBox(null)).toBeNull();
});
