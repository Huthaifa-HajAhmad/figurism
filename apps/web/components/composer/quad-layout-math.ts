import { QuadLayoutBox, QuadLayoutConfig } from '@/lib/figures/types';

export interface QuadCalculatedLayout {
  center: QuadLayoutBox;
  top: QuadLayoutBox;
  bottom: QuadLayoutBox;
  left: QuadLayoutBox;
  right: QuadLayoutBox;
  totalWidth: number;
  totalHeight: number;
  gap: number;
}

/**
 * Computes exact pixel positions and aligned dimensions for a composable
 * quad layout (center matrix/plot + optional top, bottom, left, right tracks).
 *
 * Modeled after the ggalign / ComplexHeatmap observation alignment paradigm:
 * - top and bottom tracks share exact X coordinate and width with center
 * - left and right tracks share exact Y coordinate and height with center
 */
export function computeQuadLayout(config: QuadLayoutConfig): QuadCalculatedLayout {
  const gap = Math.max(0, config.gap ?? 8);
  const totalW = config.totalWidth;
  const totalH = config.totalHeight;

  const hasTop = Boolean(config.hasTopTrack && (config.topTrackHeight ?? 0) > 0);
  const hasBottom = Boolean(config.hasBottomTrack && (config.bottomTrackHeight ?? 0) > 0);
  const hasLeft = Boolean(config.hasLeftTrack && (config.leftTrackWidth ?? 0) > 0);
  const hasRight = Boolean(config.hasRightTrack && (config.rightTrackWidth ?? 0) > 0);

  const topH = hasTop ? (config.topTrackHeight ?? 60) : 0;
  const bottomH = hasBottom ? (config.bottomTrackHeight ?? 60) : 0;
  const leftW = hasLeft ? (config.leftTrackWidth ?? 60) : 0;
  const rightW = hasRight ? (config.rightTrackWidth ?? 60) : 0;

  // Center dimensions subtract peripheral sizes and intervening gaps
  let centerW = totalW;
  if (hasLeft) centerW -= leftW + gap;
  if (hasRight) centerW -= rightW + gap;
  centerW = Math.max(10, centerW);

  let centerH = totalH;
  if (hasTop) centerH -= topH + gap;
  if (hasBottom) centerH -= bottomH + gap;
  centerH = Math.max(10, centerH);

  const centerX = hasLeft ? leftW + gap : 0;
  const centerY = hasTop ? topH + gap : 0;

  return {
    totalWidth: totalW,
    totalHeight: totalH,
    gap,
    center: {
      position: 'center',
      x: centerX,
      y: centerY,
      width: centerW,
      height: centerH,
      visible: true,
    },
    top: {
      position: 'top',
      x: centerX,
      y: 0,
      width: centerW,
      height: topH,
      visible: hasTop,
    },
    bottom: {
      position: 'bottom',
      x: centerX,
      y: centerY + centerH + gap,
      width: centerW,
      height: bottomH,
      visible: hasBottom,
    },
    left: {
      position: 'left',
      x: 0,
      y: centerY,
      width: leftW,
      height: centerH,
      visible: hasLeft,
    },
    right: {
      position: 'right',
      x: centerX + centerW + gap,
      y: centerY,
      width: rightW,
      height: centerH,
      visible: hasRight,
    },
  };
}

/**
 * Returns aligned pixel ranges for scale builders (e.g. d3.scaleBand, d3.scaleLinear).
 * Guaranteed to match inner domain bounds across aligned tracks.
 */
export function getQuadAlignedScaleRanges(layout: QuadCalculatedLayout) {
  return {
    center: {
      xRange: [0, layout.center.width] as [number, number],
      yRange: [layout.center.height, 0] as [number, number],
    },
    top: {
      xRange: [0, layout.center.width] as [number, number],
      yRange: [layout.top.height, 0] as [number, number],
    },
    bottom: {
      xRange: [0, layout.center.width] as [number, number],
      yRange: [layout.bottom.height, 0] as [number, number],
    },
    left: {
      xRange: [0, layout.left.width] as [number, number],
      yRange: [layout.center.height, 0] as [number, number],
    },
    right: {
      xRange: [0, layout.right.width] as [number, number],
      yRange: [layout.center.height, 0] as [number, number],
    },
  };
}
