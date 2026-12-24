import { describe, it, expect } from 'vitest';
import React from 'react';
import { render } from '@testing-library/react';
import { DEFAULT_STYLES } from '@/components/editor/default-styles';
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

  it('leaves out missing values instead of drawing them as a measured 0', () => {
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
    expect(circles.length).toBe(1);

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

  const mappings = { axis: 'metric', series: 'method', value: 'score' };
  const threeMetrics = (method: string, scores: unknown[]) =>
    scores.map((score, i) => ({ metric: ['Speed', 'Recall', 'Cost'][i % 3], method, score }));
  const draw = (data: object[], styles = {}) =>
    render(<RadarChart data={data} config={{ mappings }} styles={styles} width={500} height={450} />).container;
  const texts = (container: Element) => [...container.querySelectorAll('text')].map((node) => node.textContent);

  it('says that it cannot show values below 0 instead of drawing them as 0', () => {
    const container = draw(threeMetrics('A', [5, -2, 3]));
    expect(container.querySelector('.radar-series path')).toBeNull();
    expect(texts(container).join()).toMatch(/below 0/);
  });

  it('shows the mean of repeated values and says so', () => {
    const container = draw(threeMetrics('A', [2, 4, 4, 4, 4, 4]));
    const [speed, recall] = [...container.querySelectorAll('.radar-series circle')].map((dot) =>
      Math.hypot(Number(dot.getAttribute('cx')), Number(dot.getAttribute('cy')))
    );
    expect(speed / recall).toBeCloseTo(3 / 4);
    expect(texts(container).join()).toMatch(/mean of repeated values/i);
  });

  it('makes no axis and no group out of an empty name', () => {
    const container = draw([...threeMetrics('A', [1, 2, 3]), { metric: null, method: 'A', score: 1 }, { metric: 'Speed', method: '', score: 1 }]);
    expect(container.querySelectorAll('.axis-spokes line')).toHaveLength(3);
    expect(container.querySelectorAll('.radar-series path')).toHaveLength(1);
  });

  it('marks its rings with round numbers', () => {
    const container = draw(threeMetrics('A', [37, 20, 10]));
    expect([...container.querySelectorAll('.grid-levels text')].map((node) => node.textContent)).toEqual(['10', '20', '30', '40']);
  });

  it('keeps the numbers of the rings apart in a small panel', () => {
    const { container } = render(<RadarChart data={threeMetrics('A', [1, 2, 3])} config={{ mappings }} width={330} height={230} />);
    const heights = [...container.querySelectorAll('.grid-levels text')].map((node) => Number(node.getAttribute('y')));
    expect(heights.length).toBeGreaterThan(1);
    heights.slice(1).forEach((height, i) => expect(heights[i] - height).toBeGreaterThan(9));
  });

  it('uses the colours that all panels of a composed figure share', () => {
    const data = [...threeMetrics('A', [1, 2, 3]), ...threeMetrics('B', [3, 2, 1])];
    const container = draw(data, { groupColors: { A: '#111111', B: '#222222' } });
    expect([...container.querySelectorAll('.radar-series path')].map((path) => path.getAttribute('stroke'))).toEqual(['#111111', '#222222']);
  });
});

describe('a radar chart in one journal column', () => {
  const metrics = ['Accuracy', 'Sensitivity', 'Specificity', 'F1-Score', 'AUROC'];
  const data = ['Method A', 'Method B', 'Method C'].flatMap((method, i) => metrics.map((metric) => ({ metric, method, score: 0.9 - i / 10 })));
  const draw = (width: number, height: number) => {
    const { container, unmount } = render(<RadarChart data={data} config={{ mappings: { axis: 'metric', series: 'method', value: 'score' } }} styles={DEFAULT_STYLES} width={width} height={height} />);
    const spoke = container.querySelector('.axis-spokes line')!;
    const legendTop = Number(/,([-\d.]+)\)/.exec(container.querySelector('.legend-item')!.getAttribute('transform')!)![1]);
    const labels = [...container.querySelectorAll('.axis-spokes text')].map((text) => {
      const length = text.textContent!.length * 11 * 0.6;
      const start = { start: 0, middle: length / 2, end: length }[text.getAttribute('text-anchor')!]!;
      const left = width / 2 + Number(text.getAttribute('x')) - start;
      return [left, left + length];
    });
    unmount();
    return { radius: Math.abs(Number(spoke.getAttribute('y2'))), isLegendAbove: legendTop < 0, labels };
  };

  it.each([314, 321, 336])('uses the width at %i pixels, with the legend above', (size) => {
    const { radius, isLegendAbove, labels } = draw(size, size);
    expect(isLegendAbove).toBe(true);
    expect(2 * radius).toBeGreaterThan(size * 0.4);
    for (const [left, right] of labels) {
      expect(left).toBeGreaterThanOrEqual(0);
      expect(right).toBeLessThanOrEqual(size);
    }
  });

  it('keeps the legend at the side of a wide figure, where it costs no space', () => {
    const wide = draw(692, 461);
    expect(wide.isLegendAbove).toBe(false);
    expect(wide.radius).toBeGreaterThan(150);
  });
});
