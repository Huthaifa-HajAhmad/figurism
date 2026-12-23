"use client";

import React from "react";

export interface DendrogramSegment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export interface DendrogramRendererProps {
  segments: DendrogramSegment[];
  orientation: "top" | "left";
  width: number;
  height: number;
  strokeColor?: string;
  strokeWidth?: number;
  className?: string;
}

/**
 * Renders an SVG hierarchical clustering tree (dendrogram)
 * from normalized [0, 1] branch segments.
 *
 * - 'top' orientation: root at top (y=0), leaves touch bottom edge (y=height)
 * - 'left' orientation: root at left (x=0), leaves touch right edge (x=width)
 */
export function DendrogramRenderer({
  segments,
  orientation,
  width,
  height,
  strokeColor = "#4B5563",
  strokeWidth = 1.2,
  className = "",
}: DendrogramRendererProps) {
  if (!segments || segments.length === 0 || width <= 0 || height <= 0) {
    return null;
  }

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className={`block overflow-visible ${className}`}
      xmlns="http://www.w3.org/2000/svg"
    >
      <g className={`dendrogram-${orientation}`}>
        {segments.map((seg, idx) => {
          let x1Px: number;
          let y1Px: number;
          let x2Px: number;
          let y2Px: number;

          if (orientation === "top") {
            // Leaf axis is horizontal (X), tree height is vertical (Y)
            // Leaves are at norm_y = 0 -> yPx = height
            // Root is at norm_y = 1 -> yPx = 0
            x1Px = seg.x1 * width;
            y1Px = (1 - seg.y1) * height;
            x2Px = seg.x2 * width;
            y2Px = (1 - seg.y2) * height;
          } else {
            // Leaf axis is vertical (Y), tree height is horizontal (X)
            // Leaves are at norm_y = 0 -> xPx = width
            // Root is at norm_y = 1 -> xPx = 0
            x1Px = (1 - seg.y1) * width;
            y1Px = seg.x1 * height;
            x2Px = (1 - seg.y2) * width;
            y2Px = seg.x2 * height;
          }

          return (
            <line
              key={idx}
              x1={x1Px}
              y1={y1Px}
              x2={x2Px}
              y2={y2Px}
              stroke={strokeColor}
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          );
        })}
      </g>
    </svg>
  );
}
