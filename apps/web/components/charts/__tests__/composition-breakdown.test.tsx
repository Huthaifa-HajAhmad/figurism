import { describe, it, expect } from 'vitest';
import React from 'react';
import { render } from '@testing-library/react';
import { CompositionBreakdown } from '../renderers/CompositionBreakdown';

describe('CompositionBreakdown Component', () => {
  const sampleCohortData = [
    { cohort: 'Pediatric AML', consequence: 'Missense', count: 40 },
    { cohort: 'Pediatric AML', consequence: 'Nonsense', count: 10 },
    { cohort: 'Adult AML', consequence: 'Missense', count: 50 },
    { cohort: 'Adult AML', consequence: 'Nonsense', count: 50 },
  ];

  it('renders stacked bars, cohort labels, and percentage labels in normalized mode', () => {
    const { container } = render(
      <CompositionBreakdown
        data={sampleCohortData}
        config={{
          title: 'Variant Consequences Across AML Cohorts',
          mappings: { category: 'cohort', segment: 'consequence', value: 'count' },
        }}
        styles={{ panelLetter: 'B' }}
        width={600}
        height={450}
      />
    );

    const svg = container.querySelector('svg');
    expect(svg).toBeDefined();

    const texts = Array.from(container.querySelectorAll('text')).map((t) => t.textContent);
    expect(texts.some((t) => t?.includes('Pediatric AML'))).toBe(true);
    expect(texts.some((t) => t?.includes('Adult AML'))).toBe(true);
    expect(texts.some((t) => t?.includes('Variant Consequences Across AML Cohorts'))).toBe(true);
    expect(texts.some((t) => t?.includes('B'))).toBe(true);

    // Check stacked rect elements (2 categories * 2 segments = 4 rects)
    const rects = container.querySelectorAll('.stacked-series rect');
    expect(rects.length).toBe(4);

    // In normalized mode (40/50 = 80%, 10/50 = 20%, 50/100 = 50%)
    expect(texts.some((t) => t === '80%')).toBe(true);
    expect(texts.some((t) => t === '20%')).toBe(true);
    expect(texts.some((t) => t === '50%')).toBe(true);
  });

  it('aggregates multi-row unaggregated data for identical category/segment pairs without silent row drop', () => {
    // Two rows for Pediatric AML + Missense (20 + 20 = 40)
    const unaggregatedData = [
      { cohort: 'Pediatric AML', consequence: 'Missense', count: 20 },
      { cohort: 'Pediatric AML', consequence: 'Missense', count: 20 },
      { cohort: 'Pediatric AML', consequence: 'Nonsense', count: 10 },
    ];

    const { container } = render(
      <CompositionBreakdown
        data={unaggregatedData}
        config={{
          mappings: { category: 'cohort', segment: 'consequence', value: 'count' },
        }}
        width={600}
        height={450}
      />
    );

    const texts = Array.from(container.querySelectorAll('text')).map((t) => t.textContent);
    // Total is 50; Missense is (20 + 20) / 50 = 80%
    expect(texts.some((t) => t === '80%')).toBe(true);
    expect(texts.some((t) => t === '20%')).toBe(true);
  });

  it('renders raw absolute values when normalized is false', () => {
    const { container } = render(
      <CompositionBreakdown
        data={sampleCohortData}
        config={{
          normalized: false,
          mappings: { category: 'cohort', segment: 'consequence', value: 'count' },
        }}
        width={600}
        height={450}
      />
    );

    const texts = Array.from(container.querySelectorAll('text')).map((t) => t.textContent);
    expect(texts.some((t) => t === '40')).toBe(true);
    expect(texts.some((t) => t === '10')).toBe(true);
    expect(texts.some((t) => t === '50')).toBe(true);
  });

  it('keeps the legend below the title when the user sets a small top margin', () => {
    const { container } = render(
      <CompositionBreakdown
        data={sampleCohortData}
        config={{ title: 'Title', mappings: { category: 'cohort', segment: 'consequence', value: 'count' } }}
        styles={{ marginTop: 45 }}
        width={600}
        height={450}
      />
    );
    const title = [...container.querySelectorAll('text')].find((node) => node.textContent === 'Title')!;
    const legendY = Number(container.querySelector('.composition-legend')!.getAttribute('transform')!.match(/, ([\d.]+)/)![1]);
    const legendTop = legendY - 8;
    expect(legendTop).toBeGreaterThan(Number(title.getAttribute('y')) + 8);
  });
});
