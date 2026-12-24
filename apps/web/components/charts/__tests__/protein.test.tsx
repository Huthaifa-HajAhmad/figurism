import React from 'react';
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { EditorStyles } from '@/lib/figures/types';
import { readDomainList } from '@/lib/charts/protein';
import { MutationLollipop } from '../renderers/MutationLollipop';

const draw = (data: object[], styles: EditorStyles = {}) => {
  const { container } = render(<MutationLollipop data={data} styles={styles} width={600} height={400} />);
  const ticks = [...container.querySelectorAll('.x-axis .tick')].map((tick) => ({
    value: Number(tick.textContent!.replace(/,/g, '')),
    // D3 moves each tick by half a pixel, so that its line looks sharp.
    x: Number(tick.getAttribute('transform')!.match(/[\d.]+/)![0]) - 0.5,
  }));
  /** Turns a place on the axis back into an amino acid. */
  const [a, b] = ticks;
  const positionAt = (x: number) => a.value + ((x - a.x) / (b.x - a.x)) * (b.value - a.value);
  const protein = container.querySelector('.protein')!;
  return {
    notes: [...container.querySelectorAll<SVGElement>('.note')].map((note) => note.dataset.text!),
    proteinEnd: Math.round(positionAt(Number(protein.getAttribute('width')))),
    domains: [...container.querySelectorAll('.protein-domain')].map((domain) => {
      const [x, width] = ['x', 'width'].map((name) => Number(domain.querySelector('rect')!.getAttribute(name)));
      return [domain.textContent, Math.round(positionAt(x)), Math.round(positionAt(x + width))];
    }),
  };
};

const mutations = [{ pos: 120, count: 3, domain: 'Kinase' }, { pos: 200, count: 5, domain: 'Kinase' }];
const withColumns = (extra: object) => mutations.map((row) => ({ ...row, ...extra }));

describe('the length of the protein', () => {
  it('comes from the table', () => {
    const { proteinEnd, notes } = draw(withColumns({ protein_length: 500 }));
    expect(proteinEnd).toBe(500);
    expect(notes.join()).not.toMatch(/length/);
  });

  it('comes from the user before it comes from the table', () => {
    expect(draw(withColumns({ protein_length: 500 }), { proteinLength: 700 }).proteinEnd).toBe(700);
  });

  it('is not guessed silently', () => {
    expect(draw(mutations).notes.join()).toMatch(/length of the protein is not given/i);
  });

  it('is not chosen when the table holds more than one', () => {
    const { notes } = draw([{ ...mutations[0], protein_length: 300 }, { ...mutations[1], protein_length: 500 }]);
    expect(notes.join()).toMatch(/"protein_length" holds different lengths/);
  });

  it('does not hide mutations that lie behind it', () => {
    const { proteinEnd, notes } = draw(mutations, { proteinLength: 150 });
    expect(proteinEnd).toBeGreaterThanOrEqual(200);
    expect(notes.join()).toMatch(/1 mutation lies behind the given protein length of 150/);
  });
});

describe('the borders of a domain', () => {
  it('come from the table', () => {
    const { domains, notes } = draw(withColumns({ domain_start: 90, domain_end: 250, protein_length: 500 }));
    expect(domains).toEqual([['Kinase', 90, 250]]);
    expect(notes).toEqual([]);
  });

  it('come from the user, also for a domain without mutations', () => {
    const { domains, notes } = draw(mutations, { proteinLength: 500, proteinDomains: 'Kinase 80-260\nSH2: 300 – 390' });
    expect(domains).toEqual([['Kinase', 80, 260], ['SH2', 300, 390]]);
    expect(notes).toEqual([]);
  });

  it('are named as estimated when nobody gives them', () => {
    const { domains, notes } = draw(mutations, { proteinLength: 500 });
    expect(domains).toEqual([['Kinase', 120, 200]]);
    expect(notes).toEqual(['Domain borders estimated from the mutations: Kinase']);
  });
});

it('reads a list of domains, and names the lines that it cannot read', () => {
  expect(readDomainList('DNA binding 102-292\n\nOD, 325 - 356\nTAD\nX 90-20')).toEqual({
    domains: [{ name: 'DNA binding', start: 102, end: 292 }, { name: 'OD', start: 325, end: 356 }],
    unreadable: ['TAD', 'X 90-20'],
  });
});

describe('borders that do not fit together', () => {
  const withBorders = (...pairs: [number, number][]) =>
    pairs.map(([domain_start, domain_end]) => ({ pos: 60, count: 3, domain: 'ZnF', domain_start, domain_end, protein_length: 500 }));

  it('draw a domain that repeats in the protein twice, and not as one long domain', () => {
    const { domains, notes } = draw(withBorders([50, 80], [300, 330], [50, 80]));
    expect(domains).toEqual([['ZnF', 50, 80], ['ZnF', 300, 330]]);
    expect(notes).toEqual([]);
  });

  it('are left out with a note when the end comes before the start', () => {
    const { domains, notes } = draw(withBorders([250, 90]));
    expect(domains).toEqual([]);
    expect(notes.join()).toContain('Domains whose end comes before their start are left out: ZnF');
  });

  it('are named when a domain is longer than the protein', () => {
    const { notes } = draw(mutations, { proteinLength: 300, proteinDomains: 'Tail 250-500' });
    expect(notes.join()).toContain('Domains that end behind the given protein length of 300: Tail');
  });
});
