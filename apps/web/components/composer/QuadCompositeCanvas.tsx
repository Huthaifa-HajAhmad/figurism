"use client";

import React from "react";
import { QuadLayoutConfig, QuadTrackPosition } from "@/lib/figures/types";
import { computeQuadLayout, QuadCalculatedLayout } from "./quad-layout-math";

export interface QuadCompositeCanvasProps {
  width?: number;
  height?: number;
  gap?: number;
  topTrackHeight?: number;
  bottomTrackHeight?: number;
  leftTrackWidth?: number;
  rightTrackWidth?: number;
  hasTopTrack?: boolean;
  hasBottomTrack?: boolean;
  hasLeftTrack?: boolean;
  hasRightTrack?: boolean;
  zoom?: number;
  title?: string;
  centerContent: React.ReactNode;
  topContent?: React.ReactNode;
  bottomContent?: React.ReactNode;
  leftContent?: React.ReactNode;
  rightContent?: React.ReactNode;
  onTrackClick?: (position: QuadTrackPosition) => void;
}

export const QuadCompositeCanvas = React.forwardRef<HTMLDivElement, QuadCompositeCanvasProps>(
  (
    {
      width = 720,
      height = 540,
      gap = 8,
      topTrackHeight = 60,
      bottomTrackHeight = 40,
      leftTrackWidth = 60,
      rightTrackWidth = 80,
      hasTopTrack = false,
      hasBottomTrack = false,
      hasLeftTrack = false,
      hasRightTrack = false,
      zoom = 100,
      title,
      centerContent,
      topContent,
      bottomContent,
      leftContent,
      rightContent,
      onTrackClick,
    },
    ref
  ) => {
    const config: QuadLayoutConfig = {
      totalWidth: width,
      totalHeight: height,
      gap,
      topTrackHeight,
      bottomTrackHeight,
      leftTrackWidth,
      rightTrackWidth,
      hasTopTrack,
      hasBottomTrack,
      hasLeftTrack,
      hasRightTrack,
    };

    const layout: QuadCalculatedLayout = computeQuadLayout(config);

    return (
      <div
        ref={ref}
        id="figurism-quad-canvas"
        className="relative bg-white shadow-2xl rounded-xl border border-gray-200/90 transition-transform origin-center select-none overflow-hidden"
        style={{
          width: `${width}px`,
          height: `${height}px`,
          transform: `scale(${zoom / 100})`,
        }}
      >
        {/* Optional Figure Title */}
        {title && (
          <div className="absolute top-2 left-4 z-20 font-serif font-bold text-gray-900 text-sm drop-shadow-xs">
            {title}
          </div>
        )}

        {/* Center Slot (Primary Heatmap / Plot) */}
        <div
          data-quad-position="center"
          className="absolute bg-white overflow-hidden transition-all"
          style={{
            left: `${layout.center.x}px`,
            top: `${layout.center.y}px`,
            width: `${layout.center.width}px`,
            height: `${layout.center.height}px`,
          }}
          onClick={() => onTrackClick?.('center')}
        >
          {centerContent}
        </div>

        {/* Top Track (e.g. Column Dendrogram or Bar Chart) */}
        {layout.top.visible && (
          <div
            data-quad-position="top"
            className="absolute bg-white/70 overflow-hidden transition-all border-b border-gray-100"
            style={{
              left: `${layout.top.x}px`,
              top: `${layout.top.y}px`,
              width: `${layout.top.width}px`,
              height: `${layout.top.height}px`,
            }}
            onClick={() => onTrackClick?.('top')}
          >
            {topContent}
          </div>
        )}

        {/* Bottom Track (e.g. Clinical Metadata Annotations) */}
        {layout.bottom.visible && (
          <div
            data-quad-position="bottom"
            className="absolute bg-white/70 overflow-hidden transition-all border-t border-gray-100"
            style={{
              left: `${layout.bottom.x}px`,
              top: `${layout.bottom.y}px`,
              width: `${layout.bottom.width}px`,
              height: `${layout.bottom.height}px`,
            }}
            onClick={() => onTrackClick?.('bottom')}
          >
            {bottomContent}
          </div>
        )}

        {/* Left Track (e.g. Row Dendrogram) */}
        {layout.left.visible && (
          <div
            data-quad-position="left"
            className="absolute bg-white/70 overflow-hidden transition-all border-r border-gray-100"
            style={{
              left: `${layout.left.x}px`,
              top: `${layout.left.y}px`,
              width: `${layout.left.width}px`,
              height: `${layout.left.height}px`,
            }}
            onClick={() => onTrackClick?.('left')}
          >
            {leftContent}
          </div>
        )}

        {/* Right Track (e.g. Row Summary Bars or Variant Frequencies) */}
        {layout.right.visible && (
          <div
            data-quad-position="right"
            className="absolute bg-white/70 overflow-hidden transition-all border-l border-gray-100"
            style={{
              left: `${layout.right.x}px`,
              top: `${layout.right.y}px`,
              width: `${layout.right.width}px`,
              height: `${layout.right.height}px`,
            }}
            onClick={() => onTrackClick?.('right')}
          >
            {rightContent}
          </div>
        )}
      </div>
    );
  }
);

QuadCompositeCanvas.displayName = "QuadCompositeCanvas";
