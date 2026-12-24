// @vitest-environment jsdom
import { strFromU8, unzipSync } from 'fflate';
import { expect, it } from 'vitest';
import { encodePptx, placeOnSlide } from '../pptx';

const picture = { svg: '<svg xmlns="http://www.w3.org/2000/svg"/>', png: new Uint8Array([1, 2, 3]), size: { width: 400, height: 400 }, title: 'A & B', description: 'p < "0.05"\u0001' };
const files = unzipSync(encodePptx(picture));
const parse = (path: string) => new DOMParser().parseFromString(strFromU8(files[path]), 'application/xml');

it('writes parts that are valid XML and name only files that exist', () => {
  for (const path of Object.keys(files).filter((name) => /\.(xml|rels)$/.test(name))) {
    expect(parse(path).querySelector('parsererror'), path).toBeNull();
  }
  for (const path of Object.keys(files).filter((name) => name.endsWith('.rels'))) {
    const folder = path.replace(/_rels\/[^/]*$/, '');
    for (const relation of parse(path).querySelectorAll('Relationship')) {
      const target = new URL(relation.getAttribute('Target')!, `http://x/${folder}`).pathname.slice(1);
      expect(Object.keys(files), `${path} names ${target}`).toContain(target);
    }
  }
});

it('holds the figure as shapes and as pixels, with its text for screen readers', () => {
  expect(strFromU8(files['ppt/media/figure.svg'])).toBe(picture.svg);
  expect([...files['ppt/media/figure.png']]).toEqual([1, 2, 3]);
  const [, properties] = parse('ppt/slides/slide1.xml').getElementsByTagName('p:cNvPr');
  expect(properties.getAttribute('name')).toBe('A & B');
  expect(properties.getAttribute('descr')).toBe('p < "0.05"');
});

it('fits every shape into the slide without changing it', () => {
  for (const size of [{ width: 700, height: 200 }, { width: 200, height: 700 }]) {
    const { x, y, cx, cy } = placeOnSlide(size);
    expect(cx / cy).toBeCloseTo(size.width / size.height, 3);
    expect(Math.min(x, y)).toBe(360_000);
    expect([2 * x + cx, 2 * y + cy]).toEqual([12_192_000, 6_858_000].map((length) => expect.closeTo(length, -1)));
  }
});
