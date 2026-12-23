"use client";

import React, { useEffect, useRef } from "react";
import * as d3 from "d3";
import { SvgCanvas } from "../SvgCanvas";
import { ChartProps } from "./BarChart";
import { resolveChartDimensions } from "@/lib/charts/resolve-dimensions";

export function Heatmap({ data, config, styles, annotations, journalPreset, width, height }: ChartProps) {
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    if (!svgRef.current || !data || data.length === 0) return;

    const { width: resolvedW, height: resolvedH } = resolveChartDimensions(
      journalPreset,
      width,
      height,
      650,
      450
    );

    const svg = d3.select(svgRef.current);
    svg.selectAll("*").remove();

    const margin = { 
      top: styles?.marginTop || 45, 
      right: styles?.marginRight || 80, 
      bottom: styles?.marginBottom || 80, 
      left: styles?.marginLeft || 80 
    };
    const innerWidth = resolvedW - margin.left - margin.right;
    const innerHeight = resolvedH - margin.top - margin.bottom;

    const g = svg
      .append("g")
      .attr("transform", `translate(${margin.left},${margin.top})`);

    const xKey = config?.mappings?.x || Object.keys(data[0])[0];
    const yKey = config?.mappings?.y || Object.keys(data[0])[1];
    const valKey = config?.mappings?.color || Object.keys(data[0])[2];

    const xGroups = (config as any)?.colOrder || Array.from(new Set(data.map(d => String(d[xKey] || ""))));
    const yGroups = (config as any)?.rowOrder || Array.from(new Set(data.map(d => String(d[yKey] || ""))));

    const xScale = d3.scaleBand()
      .range([0, innerWidth])
      .domain(xGroups)
      .padding(0.05);

    const yScale = d3.scaleBand()
      .range([innerHeight, 0])
      .domain(yGroups)
      .padding(0.05);

    const colorLow = styles?.colors?.[0] || "#0D7377";
    const colorHigh = styles?.colors?.[1] || "#E07A5F";

    const colorScale = d3.scaleSequential()
      .interpolator(d3.interpolateRgb(colorLow, colorHigh))
      .domain([d3.min(data, d => Number(d[valKey])) || 0, d3.max(data, d => Number(d[valKey])) || 0]);

    // Render Column Dendrogram above matrix if provided
    const colDendro = (config as any)?.colDendrogram;
    if (colDendro && Array.isArray(colDendro) && colDendro.length > 0) {
      const dendroHeight = Math.min(margin.top - 10, 40);
      const dendroG = g.append("g").attr("class", "heatmap-col-dendrogram");
      colDendro.forEach((seg: any) => {
        dendroG.append("line")
          .attr("x1", seg.x1 * innerWidth)
          .attr("y1", -(seg.y1 * dendroHeight))
          .attr("x2", seg.x2 * innerWidth)
          .attr("y2", -(seg.y2 * dendroHeight))
          .attr("stroke", "#4B5563")
          .attr("stroke-width", 1.2);
      });
    }

    // Render Row Dendrogram left of matrix if provided
    const rowDendro = (config as any)?.rowDendrogram;
    if (rowDendro && Array.isArray(rowDendro) && rowDendro.length > 0) {
      const dendroWidth = Math.min(margin.left - 15, 45);
      const dendroG = g.append("g").attr("class", "heatmap-row-dendrogram");
      rowDendro.forEach((seg: any) => {
        dendroG.append("line")
          .attr("x1", -(seg.y1 * dendroWidth))
          .attr("y1", seg.x1 * innerHeight)
          .attr("x2", -(seg.y2 * dendroWidth))
          .attr("y2", seg.x2 * innerHeight)
          .attr("stroke", "#4B5563")
          .attr("stroke-width", 1.2);
      });
    }

    // Axes
    g.append("g")
      .attr("transform", `translate(0,${innerHeight})`)
      .call(d3.axisBottom(xScale).tickSize(0))
      .selectAll("text")
      .attr("transform", "rotate(-45)")
      .style("text-anchor", "end")
      .attr("font-family", "DM Sans, sans-serif")
      .attr("font-size", styles?.xTickFontSize || styles?.fontSize || 11);

    g.append("g")
      .call(d3.axisLeft(yScale).tickSize(0))
      .selectAll("text")
      .attr("font-family", "DM Sans, sans-serif")
      .attr("font-size", styles?.yTickFontSize || styles?.fontSize || 11);

    // Cells
    g.selectAll("rect")
      .data(data, (d: any) => String(d[xKey]) + ":" + String(d[yKey]))
      .join("rect")
      .attr("x", (d: any) => xScale(String(d[xKey])) || 0)
      .attr("y", (d: any) => yScale(String(d[yKey])) || 0)
      .attr("rx", 3)
      .attr("ry", 3)
      .attr("width", xScale.bandwidth())
      .attr("height", yScale.bandwidth())
      .style("fill", (d: any) => colorScale(Number(d[valKey])));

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
        .attr("fill", styles?.titleColor || "#111")
        .text(titleText);
    }
  }, [data, config, styles, annotations, journalPreset, width, height]);

  return <SvgCanvas ref={svgRef} width={width} height={height} journalPreset={journalPreset} />;
}
