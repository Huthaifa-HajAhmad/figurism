import { describe, it, expect } from 'vitest';
import React from 'react';
import { render } from '@testing-library/react';
import { RadarChart } from '../renderers/RadarChart';

describe('RadarChart Component', () => {
  const sampleData = [
    { metric: 'Accuracy', method: 'ModelA', score: 0.95 },
    { metric: 'Sensitivity', method: 'ModelA', score: 0.90 },
    { metric: 'Specificity', method: 'ModelA', score: 0.92 },
    { metric: 'F1', method: 'ModelA', score: 0.91 },
    { metric: 'Accuracy', method: 'ModelB', score: 0.88 },
    { metric: 'Sensitivity', method: 'ModelB', score: 0.85 },
    { metric: 'Specificity', method: 'ModelB', score: 0.89 },
    { metric: 'F1', method: 'ModelB', score: 0.87 },
  ];

  it('renders radar spokes, concentric polygon webs, and series polygon paths', () => {
    const { container } = render(
      <RadarChart
        data={sampleData}
        config={{
          title: 'Genomic Classifier Benchmark',
          mappings: { axis: 'metric', series: 'method', value: 'score' },
        }}
        styles={{ panelLetter: 'A' }}
        width={500}
        height={450}
      />
    );

    const svg = container.querySelector('svg');
    expect(svg).toBeDefined();

    // Check axis labels
    const texts = Array.from(container.querySelectorAll('text')).map((t) => t.textContent);
    expect(texts.some((t) => t?.includes('Accuracy'))).toBe(true);
    expect(texts.some((t) => t?.includes('Sensitivity'))).toBe(true);
    expect(texts.some((t) => t?.includes('Genomic Classifier Benchmark'))).toBe(true);
    expect(texts.some((t) => t?.includes('A'))).toBe(true);

    // Check spoke lines and concentric polygon levels
    const lines = container.querySelectorAll('.axis-spokes line');
    expect(lines.length).toBe(4); // 4 metrics

    // Check series paths
    const seriesPaths = container.querySelectorAll('.radar-series path');
    expect(seriesPaths.length).toBe(2); // 2 methods

    // Check vertex circles
    const circles = container.querySelectorAll('.radar-series circle');
    expect(circles.length).toBe(8); // 4 metrics * 2 methods
  });

  it('safely handles non-numeric and NaN values without generating NaN in SVG coordinates', () => {
    const malformedData = [
      { metric: 'Accuracy', method: 'ModelA', score: 'N/A' },
      { metric: 'Sensitivity', method: 'ModelA', score: null },
      { metric: 'Specificity', method: 'ModelA', score: NaN },
      { metric: 'F1', method: 'ModelA', score: 0.85 },
    ];

    const { container } = render(
      <RadarChart
        data={malformedData}
        config={{
          mappings: { axis: 'metric', series: 'method', value: 'score' },
        }}
        width={500}
        height={450}
      />
    );

    const circles = container.querySelectorAll('.radar-series circle');
    expect(circles.length).toBe(4);

    circles.forEach((circle) => {
      const cx = circle.getAttribute('cx');
      const cy = circle.getAttribute('cy');
      expect(cx).not.toBe('NaN');
      expect(cy).not.toBe('NaN');
      expect(Number.isFinite(Number(cx))).toBe(true);
      expect(Number.isFinite(Number(cy))).toBe(true);
    });

    const path = container.querySelector('.radar-series path');
    const d = path?.getAttribute('d') || '';
    expect(d).not.toContain('NaN');
  });

  it('renders a helpful message when fewer than 3 metrics are provided', () => {
    const degenerateData = [
      { metric: 'Accuracy', method: 'ModelA', score: 0.9 },
      { metric: 'Sensitivity', method: 'ModelA', score: 0.8 },
    ];

    const { container } = render(
      <RadarChart
        data={degenerateData}
        config={{
          mappings: { axis: 'metric', series: 'method', value: 'score' },
        }}
        width={500}
        height={450}
      />
    );

    const texts = Array.from(container.querySelectorAll('text')).map((t) => t.textContent);
    expect(texts.some((t) => t?.includes('at least 3 distinct metrics'))).toBe(true);
  });
});
