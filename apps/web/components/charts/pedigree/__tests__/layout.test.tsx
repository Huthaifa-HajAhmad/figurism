import React from 'react';
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { getTemplateDefaultData } from '@/lib/sample-data/template-defaults';
import { PedigreeTree } from '../../renderers/PedigreeTree';

const keys = ['individualId', 'paternalId', 'maternalId', 'sex', 'affected', 'carrier', 'deceased', 'proband', 'genotype', 'age', 'condition', 'label'];
const mappings = Object.fromEntries(keys.map((key) => [key, key]));

function drawExample() {
  const { container } = render(
    <PedigreeTree data={getTemplateDefaultData('pedigree-tree')} config={{ title: 'Family', mappings }} width={700} height={480} />
  );
  const people = [...container.querySelectorAll('.pedigree-nodes > g')].map((node) => {
    const [x, y] = node.getAttribute('transform')!.match(/-?[\d.]+/g)!.map(Number);
    return { name: node.getAttribute('aria-label')!, x: x!, y: y! };
  });
  return { container, people };
}

describe('family tree layout', () => {
  it('ends the line to every child at the top of the symbol', () => {
    const { container, people } = drawExample();
    const lines = [...container.querySelectorAll('.pedigree-sibship-layer path')].flatMap((path) => path.getAttribute('d')!.split(' M '));
    const ends = lines.map((line) => line.match(/-?[\d.]+/g)!.slice(-2).map(Number));
    const children = people.filter((person) => person.y > Math.min(...people.map((other) => other.y)));

    expect(children.length).toBeGreaterThan(2);
    for (const child of children) {
      expect(ends.some(([x, y]) => Math.abs(x! - child.x) < 1 && Math.abs(y! - (child.y - 22)) < 1), child.name).toBe(true);
    }
  });

  it('keeps people of one generation on one line', () => {
    const { people } = drawExample();
    expect(new Set(people.map((person) => person.y)).size).toBe(3);
  });

  it('puts the legend next to the tree', () => {
    const { container, people } = drawExample();
    const numbers = (element: Element) => element.getAttribute('transform')!.match(/-?[\d.]+/g)!.map(Number);
    const legend = container.querySelector('.pedigree-publication-legend')!;
    const [legendX] = numbers(legend.firstElementChild!);
    const [treeX, , scale] = numbers(container.querySelector('.pedigree-tree')!);
    const labelsBesideMiddle = 50;
    const right = treeX + (Math.max(...people.map((person) => person.x)) + labelsBesideMiddle) * scale;
    expect(numbers(legend.parentElement!)[0] + legendX).toBeGreaterThan(right);
  });

  it('hides a line behind labels only where it starts below a person, so lines of other couples stay complete', () => {
    const { container } = drawExample();
    const withBackground = [...container.querySelectorAll('.label-background')].map((rect) => rect.parentElement!.getAttribute('aria-label'));
    expect(withBackground).toEqual(['male: Brother (carrier)']);
  });
});
