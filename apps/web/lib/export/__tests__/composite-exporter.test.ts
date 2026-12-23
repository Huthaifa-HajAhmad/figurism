import { describe, it, expect } from 'vitest';
import { assembleCompositeSvg, assembleQuadCompositeSvg } from '../composite-exporter';
import { computeCompositeLayout } from '@/components/composer/layout-math';
import { computeQuadLayout } from '@/components/composer/quad-layout-math';

describe('assembleCompositeSvg', () => {
  it('assembles a unified SVG with panel groups and letter elements', () => {
    // Create mock container with child slot elements
    const container = document.createElement('div');
    
    // Slot 0
    const slot0 = document.createElement('div');
    slot0.setAttribute('data-slot-index', '0');
    const svg0 = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg0.setAttribute('data-figure', 'true');
    const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    circle.setAttribute('cx', '50');
    circle.setAttribute('cy', '50');
    svg0.appendChild(circle);
    slot0.appendChild(svg0);
    container.appendChild(slot0);

    // Slot 1
    const slot1 = document.createElement('div');
    slot1.setAttribute('data-slot-index', '1');
    const svg1 = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg1.setAttribute('data-figure', 'true');
    const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    rect.setAttribute('width', '40');
    svg1.appendChild(rect);
    slot1.appendChild(svg1);
    container.appendChild(slot1);

    const slots = computeCompositeLayout('1x2', 600, 300, 16);
    const panels = [
      {
        id: 'p1',
        slotIndex: 0,
        letter: 'A',
        templateId: 'scatter-plot',
        data: [],
        columnMappings: {},
        styles: {},
      },
      {
        id: 'p2',
        slotIndex: 1,
        letter: 'B',
        templateId: 'bar-chart',
        data: [],
        columnMappings: {},
        styles: {},
      },
    ];

    const compositeSvg = assembleCompositeSvg(container, {
      totalWidth: 600,
      totalHeight: 300,
      slots,
      panels,
      panelLetterFormat: '(A)',
      panelLetterFontSize: 18,
    });

    expect(compositeSvg.tagName.toLowerCase()).toBe('svg');
    expect(compositeSvg.getAttribute('width')).toBe('600');
    expect(compositeSvg.getAttribute('height')).toBe('300');

    // Should contain 2 panel groups
    const groups = compositeSvg.querySelectorAll('g');
    expect(groups.length).toBe(2);

    // Should contain panel text letters
    const texts = compositeSvg.querySelectorAll('text');
    expect(texts.length).toBe(2);
    expect(texts[0].textContent).toBe('(A)');
    expect(texts[1].textContent).toBe('(B)');
  });

  it('supports sans-serif font family and alternative letter formats', () => {
    const container = document.createElement('div');
    const slot0 = document.createElement('div');
    slot0.setAttribute('data-slot-index', '0');
    const svg0 = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg0.setAttribute('data-figure', 'true');
    slot0.appendChild(svg0);
    container.appendChild(slot0);

    const slots = computeCompositeLayout('1x2', 400, 300, 10);
    const panels = [
      {
        id: 'p1',
        slotIndex: 0,
        letter: 'A',
        templateId: 'volcano-plot',
        data: [],
        columnMappings: {},
        styles: {},
      },
    ];

    const compositeSvg = assembleCompositeSvg(container, {
      totalWidth: 400,
      totalHeight: 300,
      slots,
      panels,
      panelLetterFormat: 'Fig. 1A',
      panelLetterFontSize: 20,
      panelLetterFontFamily: 'sans',
    });

    const text = compositeSvg.querySelector('text');
    expect(text?.textContent).toBe('Fig. 1A');
    expect(text?.getAttribute('font-family')).toContain('Inter');
    expect(text?.getAttribute('font-size')).toBe('20');
  });
});

describe('assembleQuadCompositeSvg', () => {
  it('assembles a unified SVG containing center, top, and left tracks with title', () => {
    const container = document.createElement('div');

    // Center element
    const centerEl = document.createElement('div');
    centerEl.setAttribute('data-quad-position', 'center');
    const centerSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    rect.setAttribute('fill', '#0D7377');
    centerSvg.appendChild(rect);
    centerEl.appendChild(centerSvg);
    container.appendChild(centerEl);

    // Top track element (dendrogram)
    const topEl = document.createElement('div');
    topEl.setAttribute('data-quad-position', 'top');
    const topSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    const topPath = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    topSvg.appendChild(topPath);
    topEl.appendChild(topSvg);
    container.appendChild(topEl);

    // Left track element
    const leftEl = document.createElement('div');
    leftEl.setAttribute('data-quad-position', 'left');
    const leftSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    const leftPath = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    leftSvg.appendChild(leftPath);
    leftEl.appendChild(leftSvg);
    container.appendChild(leftEl);

    const layout = computeQuadLayout({
      totalWidth: 600,
      totalHeight: 500,
      gap: 8,
      topTrackHeight: 60,
      leftTrackWidth: 60,
      hasTopTrack: true,
      hasLeftTrack: true,
    });

    const compositeSvg = assembleQuadCompositeSvg(container, {
      totalWidth: 600,
      totalHeight: 500,
      layout,
      title: 'Clustered Expression Heatmap',
    });

    expect(compositeSvg.tagName.toLowerCase()).toBe('svg');
    expect(compositeSvg.getAttribute('width')).toBe('600');
    expect(compositeSvg.getAttribute('height')).toBe('500');

    // Check title element
    const titleText = Array.from(compositeSvg.querySelectorAll('text')).find(
      (t) => t.textContent === 'Clustered Expression Heatmap'
    );
    expect(titleText).toBeDefined();

    // Check quad groups
    const centerGroup = compositeSvg.querySelector('.figurism-quad-center');
    expect(centerGroup).toBeDefined();
    expect(centerGroup?.getAttribute('transform')).toBe(`translate(${layout.center.x}, ${layout.center.y})`);

    const topGroup = compositeSvg.querySelector('.figurism-quad-top');
    expect(topGroup).toBeDefined();
    expect(topGroup?.getAttribute('transform')).toBe(`translate(${layout.top.x}, ${layout.top.y})`);

    const leftGroup = compositeSvg.querySelector('.figurism-quad-left');
    expect(leftGroup).toBeDefined();
    expect(leftGroup?.getAttribute('transform')).toBe(`translate(${layout.left.x}, ${layout.left.y})`);
  });
});

