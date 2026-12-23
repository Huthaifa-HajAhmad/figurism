import { describe, it, expect } from 'vitest';
import { computeCompositeLayout, formatPanelLetter } from '../layout-math';

describe('formatPanelLetter', () => {
  it('formats standard letters correctly', () => {
    expect(formatPanelLetter('A', '(A)')).toBe('(A)');
    expect(formatPanelLetter('b', 'A')).toBe('B');
    expect(formatPanelLetter('C', 'a')).toBe('c');
    expect(formatPanelLetter('d', '(a)')).toBe('(d)');
    expect(formatPanelLetter('E', 'A.')).toBe('E.');
    expect(formatPanelLetter('F', 'Panel A')).toBe('Panel F');
    expect(formatPanelLetter('G', '[A]')).toBe('[G]');
    expect(formatPanelLetter('D', 'Fig. 1A')).toBe('Fig. 1D');
    expect(formatPanelLetter('Legend', 'Panel A')).toBe('Legend');
    expect(formatPanelLetter('legend', '(A)')).toBe('Legend');
  });
});

describe('computeCompositeLayout', () => {
  it('computes 1x2 layout with 2 horizontal panels and custom column ratio', () => {
    // Default 50/50
    const layout = computeCompositeLayout('1x2', 600, 400, 20);
    expect(layout).toHaveLength(2);
    expect(layout[0].width).toBe(290);
    expect(layout[0].height).toBe(400);
    expect(layout[0].x).toBe(0);

    expect(layout[1].width).toBe(290);
    expect(layout[1].x).toBe(310);
    expect(layout[1].defaultLetter).toBe('B');

    // 60/40 Split Ratio
    const layout60 = computeCompositeLayout('1x2', 600, 400, 20, { splitRatioCol: 0.6 });
    expect(layout60[0].width).toBe(348); // (600 - 20) * 0.6 = 348
    expect(layout60[1].width).toBe(232); // 580 - 348 = 232
  });

  it('computes 2x2 layout with 4 quadrant panels', () => {
    const layout = computeCompositeLayout('2x2', 600, 400, 20);
    expect(layout).toHaveLength(4);
    expect(layout[0].width).toBe(290);
    expect(layout[0].height).toBe(190);
    expect(layout[0].x).toBe(0);
    expect(layout[0].y).toBe(0);

    expect(layout[3].width).toBe(290);
    expect(layout[3].height).toBe(190);
    expect(layout[3].x).toBe(310);
    expect(layout[3].y).toBe(210);
    expect(layout[3].defaultLetter).toBe('D');
  });

  it('computes asymmetric 1_top_2_bottom layout with custom row ratio', () => {
    const layout = computeCompositeLayout('1_top_2_bottom', 600, 400, 20, { splitRatioRow: 0.6 });
    expect(layout).toHaveLength(3);
    // Panel A is full width, 60% height: (400 - 20) * 0.6 = 228
    expect(layout[0].width).toBe(600);
    expect(layout[0].height).toBe(228);
    expect(layout[0].x).toBe(0);
    expect(layout[0].y).toBe(0);

    // Panel B & C are half width on bottom, remaining 152 height
    expect(layout[1].width).toBe(290);
    expect(layout[1].height).toBe(152);
    expect(layout[1].x).toBe(0);
    expect(layout[1].y).toBe(248);

    expect(layout[2].width).toBe(290);
    expect(layout[2].height).toBe(152);
    expect(layout[2].x).toBe(310);
    expect(layout[2].y).toBe(248);
  });

  it('computes 3x1 and 1x3 strip layouts', () => {
    const layout3x1 = computeCompositeLayout('3x1', 600, 320, 10);
    expect(layout3x1).toHaveLength(3);
    // (320 - 20) / 3 = 100
    expect(layout3x1[0].height).toBe(100);
    expect(layout3x1[1].y).toBe(110);
    expect(layout3x1[2].y).toBe(220);

    const layout1x3 = computeCompositeLayout('1x3', 620, 300, 10);
    expect(layout1x3).toHaveLength(3);
    // (620 - 20) / 3 = 200
    expect(layout1x3[0].width).toBe(200);
    expect(layout1x3[1].x).toBe(210);
    expect(layout1x3[2].x).toBe(420);
  });

  it('computes 2x3 and 3x2 matrix layouts', () => {
    const layout2x3 = computeCompositeLayout('2x3', 620, 420, 10);
    expect(layout2x3).toHaveLength(6);
    expect(layout2x3[0].width).toBe(200);
    expect(layout2x3[0].height).toBe(205);
    expect(layout2x3[5].defaultLetter).toBe('F');

    const layout3x2 = computeCompositeLayout('3x2', 610, 320, 10);
    expect(layout3x2).toHaveLength(6);
    // (610 - 10) / 2 = 300
    expect(layout3x2[0].width).toBe(300);
    // (320 - 20) / 3 = 100
    expect(layout3x2[0].height).toBe(100);
  });

  it('computes genomics_trio_legend layout with dedicated 4th legend slot', () => {
    const layout = computeCompositeLayout('genomics_trio_legend', 600, 400, 20);
    expect(layout).toHaveLength(4);
    expect(layout[0].defaultLetter).toBe('A');
    expect(layout[1].defaultLetter).toBe('B');
    expect(layout[2].defaultLetter).toBe('C');
    expect(layout[3].defaultLetter).toBe('Legend');
    expect(layout[3].isLegendSlot).toBe(true);
    expect(layout[3].x).toBe(310);
    expect(layout[3].y).toBe(210);
  });

  it('computes 1_track_2_bottom layout for wide genomic track plus 2 subpanels', () => {
    const layout = computeCompositeLayout('1_track_2_bottom', 700, 500, 20, { splitRatioRow: 0.4 });
    expect(layout).toHaveLength(3);
    // Track panel A is full width: 700, height: (500 - 20) * 0.4 = 192
    expect(layout[0].width).toBe(700);
    expect(layout[0].height).toBe(192);
    expect(layout[0].defaultLetter).toBe('A');

    // Panels B and C are side-by-side on bottom
    expect(layout[1].width).toBe(340); // (700 - 20) / 2 = 340
    expect(layout[1].y).toBe(212);
    expect(layout[2].x).toBe(360);
    expect(layout[2].width).toBe(340);

    // Verify clamping (e.g. splitRatioRow: 0.95 clamps to 0.8)
    const clampedLayout = computeCompositeLayout('1_track_2_bottom', 700, 500, 20, { splitRatioRow: 0.95 });
    expect(clampedLayout[0].height).toBe(Math.round(480 * 0.8));
  });
});

