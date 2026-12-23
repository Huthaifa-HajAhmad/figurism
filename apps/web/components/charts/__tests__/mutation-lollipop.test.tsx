import { describe, it, expect } from 'vitest';
import React from 'react';
import { render } from '@testing-library/react';
import { MutationLollipop } from '../renderers/MutationLollipop';

describe('MutationLollipop Component', () => {
  const sampleVariants = [
    { pos: 175, count: 48, hgvsp: 'p.R175H', mutation_type: 'missense', domain: 'DBD' },
    { pos: 248, count: 62, hgvsp: 'p.R248Q', mutation_type: 'missense', domain: 'DBD' },
    { pos: 273, count: 55, hgvsp: 'p.R273H', mutation_type: 'missense', domain: 'DBD' },
    { pos: 196, count: 18, hgvsp: 'p.R196*', mutation_type: 'nonsense', domain: 'DBD' },
  ];

  it('renders protein backbone, domain capsules, and variant lollipop heads', () => {
    const { container } = render(
      <MutationLollipop
        data={sampleVariants}
        config={{
          title: 'TP53 Mutation Profile',
          mappings: {
            pos: 'pos',
            count: 'count',
            hgvsp: 'hgvsp',
            mutation_type: 'mutation_type',
            domain: 'domain',
          },
        }}
        width={750}
        height={400}
      />
    );

    const svg = container.querySelector('svg');
    expect(svg).toBeDefined();

    // Check hotspot labels
    const texts = Array.from(container.querySelectorAll('text')).map((t) => t.textContent);
    expect(texts.some((t) => t?.includes('p.R248Q'))).toBe(true);

    // Check lollipop pin heads (circles)
    const circles = container.querySelectorAll('circle');
    expect(circles.length).toBeGreaterThanOrEqual(4);
  });
});
