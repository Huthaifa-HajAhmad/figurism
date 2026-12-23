"use client";

import React, { useEffect, useRef } from "react";
import * as d3 from "d3";
import { SvgCanvas } from "../SvgCanvas";
import { resolveChartDimensions } from "@/lib/charts/resolve-dimensions";

export interface ManhattanPlotProps {
  data: any[];
  config?: any;
  styles?: any;
  annotations?: any[];
  journalPreset?: string;
  width?: number;
  height?: number;
}

export const ManhattanPlot: React.FC<ManhattanPlotProps> = ({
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
      720,
      420
    );

    const svg = d3.select(svgRef.current);
    svg.selectAll("*").remove();

    const margin = { 
      top: styles?.marginTop || 30, 
      right: styles?.marginRight || 25, 
      bottom: styles?.marginBottom || 50, 
      left: styles?.marginLeft || 55 
    };
    const w = resolvedW - margin.left - margin.right;
    const h = resolvedH - margin.top - margin.bottom;

    const g = svg
      .append("g")
      .attr("transform", `translate(${margin.left},${margin.top})`);

    const chrs = Array.from(new Set(data.map(d => String(d.chromosome))));
    const sorted = [...data].sort((a,b) => String(a.chromosome).localeCompare(String(b.chromosome)) || a.position - b.position);

    const x = d3.scaleLinear()
      .domain([0, sorted.length])
      .range([0, w]);

    const y = d3.scaleLinear()
      .domain([0, d3.max(sorted, d => -Math.log10(d.pvalue)) as number])
      .range([h, 0]);

    g.append("g")
      .attr("transform", `translate(0,${h})`)
      .call(d3.axisBottom(x).tickFormat(() => ""));

    g.append("g")
      .call(d3.axisLeft(y));
      
    const pSuggestive = -Math.log10(1e-5);
    const pSignif = -Math.log10(5e-8);
    
    g.append("line")
      .attr("x1", 0).attr("x2", w)
      .attr("y1", y(pSuggestive)).attr("y2", y(pSuggestive))
      .attr("stroke", "#3D405B").attr("stroke-dasharray", "4,4");
      
    g.append("line")
      .attr("x1", 0).attr("x2", w)
      .attr("y1", y(pSignif)).attr("y2", y(pSignif))
      .attr("stroke", "#E07A5F").attr("stroke-dasharray", "4,4");
    
    g.selectAll("circle")
      .data(sorted)
      .enter()
      .append("circle")
      .attr("cx", (d, i) => x(i))
      .attr("cy", d => y(-Math.log10(d.pvalue)))
      .attr("r", styles?.pointRadius || 3)
      .attr("fill", d => chrs.indexOf(String(d.chromosome)) % 2 === 0 ? ((styles?.colors && styles.colors[0]) || "#0D7377") : "#3D405B");
      
  }, [data, config, styles, annotations, journalPreset, width, height]);

  return <SvgCanvas ref={svgRef} width={width} height={height} journalPreset={journalPreset} />;
};
