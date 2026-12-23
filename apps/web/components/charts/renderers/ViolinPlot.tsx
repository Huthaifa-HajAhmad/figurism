"use client";

import React, { useEffect, useRef } from "react";
import * as d3 from "d3";
import { SvgCanvas } from "../SvgCanvas";
import { resolveChartDimensions } from "@/lib/charts/resolve-dimensions";

export interface ViolinPlotProps {
  data: any[];
  config?: any;
  styles?: any;
  annotations?: any[];
  journalPreset?: string;
  width?: number;
  height?: number;
}

export const ViolinPlot: React.FC<ViolinPlotProps> = ({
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
      600,
      400
    );

    const svg = d3.select(svgRef.current);
    svg.selectAll("*").remove();

    const margin = { 
      top: styles?.marginTop || 35, 
      right: styles?.marginRight || 30, 
      bottom: styles?.marginBottom || 50, 
      left: styles?.marginLeft || 55 
    };
    const w = resolvedW - margin.left - margin.right;
    const h = resolvedH - margin.top - margin.bottom;

    const g = svg
      .append("g")
      .attr("transform", `translate(${margin.left},${margin.top})`);

    const xKey = config?.mappings?.x || config?.mappings?.group || "group";
    const yKey = config?.mappings?.y || config?.mappings?.value || "value";

    const groups = Array.from(new Set(data.map(d => String(d[xKey] || "Group"))));
    
    const x = d3.scaleBand()
      .domain(groups)
      .range([0, w])
      .padding(0.15);
      
    const yMin = d3.min(data, d => Number(d[yKey])) || 0;
    const yMax = d3.max(data, d => Number(d[yKey])) || 10;

    const y = d3.scaleLinear()
      .domain([yMin > 0 ? 0 : yMin * 1.05, yMax * 1.1])
      .nice()
      .range([h, 0]);

    g.append("g")
      .attr("transform", `translate(0,${h})`)
      .call(d3.axisBottom(x));

    g.append("g")
      .call(d3.axisLeft(y));
      
    const kde = (kernel: any, thresholds: any, vals: number[]) => {
      return thresholds.map((t: any) => [t, d3.mean(vals, d => kernel(t - d)) || 0]);
    };
    const epanechnikov = (bandwidth: number) => {
      return (xVal: number) => Math.abs(xVal /= bandwidth) <= 1 ? 0.75 * (1 - xVal * xVal) / bandwidth : 0;
    };
    
    const colorPalette = (styles?.colors && styles.colors.length > 0)
      ? styles.colors
      : ["#0D7377", "#E07A5F", "#3D405B", "#F4A261", "#2A9D8F"];
    const color = d3.scaleOrdinal().range(colorPalette);

    groups.forEach((grp) => {
        const groupData = data.filter(d => String(d[xKey] || "Group") === grp).map(d => Number(d[yKey]));
        if (groupData.length === 0) return;

        const thresholds = y.ticks(40);
        const density = kde(epanechnikov(Math.max(1, (yMax - yMin) / 10)), thresholds, groupData);
        
        const maxDensity = Number(d3.max(density, (d: any) => Number(d[1])) ?? 0.1);
        const xNum = d3.scaleLinear()
            .domain([-maxDensity, maxDensity])
            .range([0, x.bandwidth()]);
            
        const gViolin = g.append("g")
            .attr("transform", `translate(${x(grp) ?? 0},0)`);
            
        const areaGenerator = d3.area<any>()
            .x0((d: any) => xNum(-Number(d[1])))
            .x1((d: any) => xNum(Number(d[1])))
            .y((d: any) => y(Number(d[0])))
            .curve(d3.curveCatmullRom);

        gViolin.append("path")
            .datum(density)
            .attr("fill", (color(grp) as string) || "#0D7377")
            .attr("fill-opacity", 0.8)
            .attr("stroke", (color(grp) as string) || "#0D7377")
            .attr("stroke-width", 1.5)
            .attr("d", areaGenerator as any);
            
        const sortedData = groupData.sort(d3.ascending);
        const q1 = d3.quantile(sortedData, 0.25) ?? 0;
        const median = d3.quantile(sortedData, 0.5) ?? 0;
        const q3 = d3.quantile(sortedData, 0.75) ?? 0;
        
        gViolin.append("rect")
            .attr("x", x.bandwidth() / 2 - 3)
            .attr("y", y(q3))
            .attr("width", 6)
            .attr("height", Math.max(2, y(q1) - y(q3)))
            .attr("fill", "#111827");
            
        gViolin.append("circle")
            .attr("cx", x.bandwidth() / 2)
            .attr("cy", y(median))
            .attr("r", 3)
            .attr("fill", "#FFFFFF")
            .attr("stroke", "#111827")
            .attr("stroke-width", 1.5);
    });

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
