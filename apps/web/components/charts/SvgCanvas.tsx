"use client";

import React, { forwardRef, useContext } from "react";
import { resolveChartDimensions } from "@/lib/charts/resolve-dimensions";
import { toUnits } from "@/lib/charts/print-scale";
import { ChartDescription } from "./chart-description";

export interface SvgCanvasProps extends React.SVGProps<SVGSVGElement> {
  width?: number;
  height?: number;
  journalPreset?: string;
  children?: React.ReactNode;
}

export const SvgCanvas = forwardRef<SVGSVGElement, SvgCanvasProps>(
  ({ width, height, journalPreset, children, className, ...props }, ref) => {
    const { width: w, height: h } = resolveChartDimensions(journalPreset, width, height);
    const units = toUnits({ width: w, height: h }, journalPreset);
    const description = useContext(ChartDescription);

    return (
      <svg
        ref={ref}
        data-figure="true"
        role="img"
        aria-label={description?.description}
        width={w}
        height={h}
        viewBox={`0 0 ${units.width} ${units.height}`}
        className={`bg-white border border-gray-200/80 shadow-xs rounded-lg ${className || ""}`}
        xmlns="http://www.w3.org/2000/svg"
        {...props}
      >
        {children}
      </svg>
    );
  }
);

SvgCanvas.displayName = "SvgCanvas";
