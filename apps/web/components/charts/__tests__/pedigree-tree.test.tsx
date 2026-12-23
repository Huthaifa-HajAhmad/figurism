import { describe, it, expect } from 'vitest';
import React from 'react';
import { render } from '@testing-library/react';
import { PedigreeTree } from '../renderers/PedigreeTree';

describe('PedigreeTree Component', () => {
  const samplePedigree = [
    {
      individualId: 'I-1',
      sex: 'male',
      affected: false,
      deceased: true,
      age: 'd.78',
      genotype: 'wt',
    },
    {
      individualId: 'I-2',
      sex: 'female',
      affected: true,
      deceased: false,
      age: '74y',
      genotype: 'c.5266dupC (+/-)',
      condition: 'Breast Ca (48y)',
    },
    {
      individualId: 'II-1',
      paternalId: 'I-1',
      maternalId: 'I-2',
      sex: 'female',
      affected: true,
      carrier: true,
      proband: true,
      age: '42y',
      genotype: 'c.5266dupC (+/-)',
      condition: 'Ovarian Ca (40y)',
    },
    {
      individualId: 'II-2',
      paternalId: 'I-1',
      maternalId: 'I-2',
      sex: 'male',
      affected: false,
      carrier: true,
      deceased: false,
      age: '45y',
      genotype: 'c.5266dupC (+/-)',
    },
  ];

  it('renders SVG canvas and NSGC symbols without error', () => {
    const { container } = render(
      <PedigreeTree
        data={samplePedigree}
        config={{
          title: 'Family Pedigree Test',
          mappings: {
            individualId: 'individualId',
            paternalId: 'paternalId',
            maternalId: 'maternalId',
            sex: 'sex',
            affected: 'affected',
            carrier: 'carrier',
            deceased: 'deceased',
            proband: 'proband',
            genotype: 'genotype',
            age: 'age',
          },
        }}
        width={700}
        height={450}
      />
    );

    const svg = container.querySelector('svg');
    expect(svg).toBeDefined();

    // Check generation labels I, II
    const texts = Array.from(container.querySelectorAll('text')).map((t) => t.textContent);
    expect(texts).toContain('I');
    expect(texts).toContain('II');
    expect(texts).toContain('I-1');
    expect(texts).toContain('II-1');
    expect(texts).toContain('P'); // Proband symbol

    // Check symbols (squares and circles)
    const rects = container.querySelectorAll('rect');
    const circles = container.querySelectorAll('circle');
    expect(rects.length).toBeGreaterThan(0);
    expect(circles.length).toBeGreaterThan(0);
  });

  it('renders raw Pedigree PRO canvasData directly with insideText and consanguinity edges', () => {
    const rawCanvasData = {
      nodes: [
        { id: 'I-1', type: 'male' as const, insideText: '3', label: 'I-1', x: 100, y: 80, affected: false, carrier: false, deceased: false, proband: false, age: '' },
        { id: 'I-2', type: 'female' as const, insideText: '2', label: 'I-2', x: 260, y: 80, affected: false, carrier: false, deceased: false, proband: false, age: '' },
        { id: 'II-1', type: 'male' as const, label: 'II-1', x: 180, y: 200, affected: true, carrier: false, deceased: false, proband: true, age: '25y' },
      ],
      edges: [
        { id: 'e1', type: 'consanguinity' as const, sourceId: 'I-1', targetId: 'I-2' },
        { id: 'e2', type: 'parent-child' as const, sourceId: 'I-1', targetId: 'II-1' },
      ],
      annotations: [
        { id: 'a1', nodeId: 'II-1', text: 'Consanguineous Index', color: '#111827', fontSize: 11, position: 'below' as const },
      ],
    };

    const { container } = render(
      <PedigreeTree
        data={[]}
        config={{ canvasData: rawCanvasData, title: 'Consanguinity Test' }}
        width={720}
        height={480}
      />
    );

    const svg = container.querySelector('svg');
    expect(svg).toBeDefined();

    const texts = Array.from(container.querySelectorAll('text')).map((t) => t.textContent);
    expect(texts).toContain('3'); // insideText on I-1
    expect(texts).toContain('2'); // insideText on I-2
    expect(texts).toContain('Consanguineous Index');
    expect(texts).toContain('Consanguinity Test');

    // Consanguinity rendered as double lines or multi-line path
    const relationshipEdges = container.querySelector('.pedigree-relationship-edges');
    expect(relationshipEdges).toBeDefined();
    expect(relationshipEdges?.innerHTML).toContain('line');
  });

  it('renders publication-ready dynamic NSGC legend with active traits and scaled typography', () => {
    const richPedigree = [
      { individualId: 'I-1', sex: 'male', affected: false, deceased: true },
      { individualId: 'I-2', sex: 'female', affected: true, deceased: false },
      { individualId: 'II-1', paternalId: 'I-1', maternalId: 'I-2', sex: 'female', affected: true, carrier: true, proband: true },
    ];

    const { container } = render(
      <PedigreeTree
        data={richPedigree}
        config={{
          title: 'Legend Test Pedigree',
          mappings: {
            individualId: 'individualId',
            paternalId: 'paternalId',
            maternalId: 'maternalId',
            sex: 'sex',
            affected: 'affected',
            carrier: 'carrier',
            deceased: 'deceased',
            proband: 'proband',
          },
        }}
        width={720}
        height={480}
      />
    );

    const legendGroup = container.querySelector('.pedigree-publication-legend');
    expect(legendGroup).toBeDefined();

    const legendTexts = Array.from(legendGroup?.querySelectorAll('text') || []).map((t) => t.textContent);
    expect(legendTexts).toContain('Male');
    expect(legendTexts).toContain('Female');
    expect(legendTexts).toContain('Affected');
    expect(legendTexts).toContain('Carrier');
    expect(legendTexts).toContain('Deceased');
    expect(legendTexts).toContain('Proband');
  });
});
