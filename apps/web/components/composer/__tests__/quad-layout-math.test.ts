import { describe, it, expect } from 'vitest';
import { computeQuadLayout, getQuadAlignedScaleRanges } from '../quad-layout-math';
import { QuadLayoutConfig } from '@/lib/figures/types';

describe('computeQuadLayout', () => {
  it('computes center-only layout when no peripheral tracks are enabled', () => {
    const config: QuadLayoutConfig = {
      totalWidth: 800,
      totalHeight: 600,
      gap: 10,
    };

    const layout = computeQuadLayout(config);
    expect(layout.center).toBeDefined();
    expect(layout.center.x).toBe(0);
    expect(layout.center.y).toBe(0);
    expect(layout.center.width).toBe(800);
    expect(layout.center.height).toBe(600);
    expect(layout.center.visible).toBe(true);

    expect(layout.top.visible).toBe(false);
    expect(layout.bottom.visible).toBe(false);
    expect(layout.left.visible).toBe(false);
    expect(layout.right.visible).toBe(false);
  });

  it('computes fully articulated 4-track layout with exact pixel alignment', () => {
    const config: QuadLayoutConfig = {
      totalWidth: 800,
      totalHeight: 600,
      gap: 10,
      topTrackHeight: 80,
      bottomTrackHeight: 50,
      leftTrackWidth: 70,
      rightTrackWidth: 90,
      hasTopTrack: true,
      hasBottomTrack: true,
      hasLeftTrack: true,
      hasRightTrack: true,
    };

    const layout = computeQuadLayout(config);

    // Expected center dimensions:
    // width = 800 - 70 (left) - 90 (right) - 2 * 10 (gaps) = 800 - 180 = 620
    // height = 600 - 80 (top) - 50 (bottom) - 2 * 10 (gaps) = 600 - 150 = 450
    expect(layout.center.width).toBe(620);
    expect(layout.center.height).toBe(450);
    expect(layout.center.x).toBe(80); // leftTrackWidth (70) + gap (10)
    expect(layout.center.y).toBe(90); // topTrackHeight (80) + gap (10)

    // Top track must exactly match center X and width
    expect(layout.top.visible).toBe(true);
    expect(layout.top.x).toBe(layout.center.x);
    expect(layout.top.width).toBe(layout.center.width);
    expect(layout.top.y).toBe(0);
    expect(layout.top.height).toBe(80);

    // Bottom track must exactly match center X and width
    expect(layout.bottom.visible).toBe(true);
    expect(layout.bottom.x).toBe(layout.center.x);
    expect(layout.bottom.width).toBe(layout.center.width);
    expect(layout.bottom.y).toBe(90 + 450 + 10); // topY + centerHeight + gap = 550
    expect(layout.bottom.height).toBe(50);

    // Left track must exactly match center Y and height
    expect(layout.left.visible).toBe(true);
    expect(layout.left.x).toBe(0);
    expect(layout.left.y).toBe(layout.center.y);
    expect(layout.left.width).toBe(70);
    expect(layout.left.height).toBe(layout.center.height);

    // Right track must exactly match center Y and height
    expect(layout.right.visible).toBe(true);
    expect(layout.right.x).toBe(80 + 620 + 10); // centerX + centerWidth + gap = 710
    expect(layout.right.y).toBe(layout.center.y);
    expect(layout.right.width).toBe(90);
    expect(layout.right.height).toBe(layout.center.height);
  });

  it('computes clustered heatmap layout (top column dendrogram and left row dendrogram only)', () => {
    const config: QuadLayoutConfig = {
      totalWidth: 600,
      totalHeight: 500,
      gap: 8,
      topTrackHeight: 60,
      leftTrackWidth: 60,
      hasTopTrack: true,
      hasLeftTrack: true,
      hasBottomTrack: false,
      hasRightTrack: false,
    };

    const layout = computeQuadLayout(config);

    // centerWidth = 600 - 60 - 8 = 532
    // centerHeight = 500 - 60 - 8 = 432
    expect(layout.center.width).toBe(532);
    expect(layout.center.height).toBe(432);
    expect(layout.center.x).toBe(68);
    expect(layout.center.y).toBe(68);

    expect(layout.top.visible).toBe(true);
    expect(layout.top.width).toBe(532);
    expect(layout.top.x).toBe(68);

    expect(layout.left.visible).toBe(true);
    expect(layout.left.height).toBe(432);
    expect(layout.left.y).toBe(68);

    expect(layout.bottom.visible).toBe(false);
    expect(layout.right.visible).toBe(false);
  });
});

describe('getQuadAlignedScaleRanges', () => {
  it('produces identical X domains for center, top, and bottom tracks', () => {
    const config: QuadLayoutConfig = {
      totalWidth: 800,
      totalHeight: 600,
      gap: 10,
      topTrackHeight: 60,
      bottomTrackHeight: 40,
      leftTrackWidth: 50,
      rightTrackWidth: 70,
      hasTopTrack: true,
      hasBottomTrack: true,
      hasLeftTrack: true,
      hasRightTrack: true,
    };

    const layout = computeQuadLayout(config);
    const ranges = getQuadAlignedScaleRanges(layout);

    expect(ranges.center.xRange).toEqual([0, layout.center.width]);
    expect(ranges.center.yRange).toEqual([layout.center.height, 0]);

    // Top and bottom track X ranges match center inner width exactly
    expect(ranges.top.xRange).toEqual([0, layout.center.width]);
    expect(ranges.bottom.xRange).toEqual([0, layout.center.width]);

    // Left and right track Y ranges match center inner height exactly
    expect(ranges.left.yRange).toEqual([layout.center.height, 0]);
    expect(ranges.right.yRange).toEqual([layout.center.height, 0]);
  });
});
