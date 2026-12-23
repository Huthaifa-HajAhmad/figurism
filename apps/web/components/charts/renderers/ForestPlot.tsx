"use client";

import React, { useEffect, useRef } from "react";
import * as d3 from "d3";
import { SvgCanvas } from "../SvgCanvas";
import { resolveChartDimensions } from "@/lib/charts/resolve-dimensions";

export interface ForestPlotProps {
  data: any[];
  config?: any;
  styles?: any;
  annotations?: any[];
  journalPreset?: string;
  width?: number;
  height?: number;
}

export const ForestPlot: React.FC<ForestPlotProps> = ({
  data,
  config,
  styles,
  annotations,
  journalPreset,
  width,
  height,
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);

  useEffect(() => {
    if (!svgRef.current || !data || data.length === 0) return;

    const { width: resolvedW, height: resolvedH } = resolveChartDimensions(
      journalPreset,
      width,
      height,
      700,
      420
    );

    const svg = d3.select(svgRef.current);
    svg.selectAll("*").remove();

    const margin = { 
      top: styles?.marginTop || 35, 
      right: styles?.marginRight || 140, 
      bottom: styles?.marginBottom || 50, 
      left: styles?.marginLeft || 120 
    };
    const w = resolvedW - margin.left - margin.right;
    const h = resolvedH - margin.top - margin.bottom;

    const g = svg
      .append("g")
      .attr("transform", `translate(${margin.left},${margin.top})`);

    const studyKey = config?.mappings?.study || "study";
    const effectKey = config?.mappings?.effect || "effect";
    const lowerKey = config?.mappings?.ci_lower || "ci_lower";
    const upperKey = config?.mappings?.ci_upper || "ci_upper";

    const y = d3.scaleBand()
      .domain(data.map(d => String(d[studyKey] || d.label || "")))
      .range([0, h])
      .padding(0.5);

    const xMin = Math.min(0.1, d3.min(data, d => Number(d[lowerKey])) || 0.1);
    const xMax = Math.max(10, d3.max(data, d => Number(d[upperKey])) || 10);

    const x = d3.scaleLog()
      .domain([Math.max(0.01, xMin), Math.max(1, xMax)])
      .range([0, w]);

    g.append("g")
      .attr("transform", `translate(0,${h})`)
      .call(d3.axisBottom(x).ticks(5, "~s"));

    g.append("g")
      .call(d3.axisLeft(y));
      
    // Line of no effect (x = 1)
    g.append("line")
      .attr("x1", x(1)).attr("x2", x(1))
      .attr("y1", 0).attr("y2", h)
      .attr("stroke", "#9CA3AF").attr("stroke-dasharray", "4,4");

    const primaryColor = (styles?.colors && styles.colors[0]) || "#0D7377";

    const rows = g.selectAll(".row")
      .data(data)
      .enter()
      .append("g")
      .attr("transform", d => `translate(0,${(y(String(d[studyKey] || d.label || "")) || 0) + y.bandwidth()/2})`);
      
    rows.append("line")
        .attr("x1", d => x(Math.max(0.01, Number(d[lowerKey]) || 1)))
        .attr("x2", d => x(Math.max(0.01, Number(d[upperKey]) || 1)))
        .attr("y1", 0).attr("y2", 0)
        .attr("stroke", primaryColor)
        .attr("stroke-width", styles?.lineWidth || 2);
        
    rows.append("rect")
        .attr("x", d => x(Math.max(0.01, Number(d[effectKey]) || 1)) - 4)
        .attr("y", -4)
        .attr("width", 8)
        .attr("height", 8)
        .attr("fill", primaryColor);
        
    rows.append("text")
        .attr("x", w + 15)
        .attr("y", 4)
        .text(d => `${d[effectKey]} (${d[lowerKey]}-${d[upperKey]})`)
        .attr("font-size", "11px")
        .attr("font-family", "ui-monospace, monospace")
        .attr("fill", "#374151");

    // Title
    const titleText = config?.title || styles?.title;
    if (titleText) {
      svg
        .append("text")
        .attr("x", resolvedW / 2)
        .attr("y", margin.top / 2 + 5)
        .attr("text-anchor", "middle")
        .attr("font-family", "DM Serif Display, serif")
        .attr("font-size", styles?.titleFontSize || 16)
        .attr("fill", styles?.titleColor || "#111827")
        .text(titleText);
    }
      
  }, [data, config, styles, annotations, journalPreset, width, height]);

  return <SvgCanvas ref={svgRef} width={width} height={height} journalPreset={journalPreset} />;
};
