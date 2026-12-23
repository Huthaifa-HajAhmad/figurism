"use client";

import React, { useEffect, useRef } from "react";
import * as d3 from "d3";
import { SvgCanvas } from "../SvgCanvas";
import { ChartProps } from "./BarChart";

import { resolveChartDimensions } from "@/lib/charts/resolve-dimensions";

const CATEGORICAL_COLORS = ["#0D7377", "#E07A5F", "#3D5A80", "#F4F1DE", "#81B29A"];

export function LineChart({ data, config, styles, annotations, journalPreset, width, height }: ChartProps) {
  const svgRef = useRef<SVGSVGElement>(null);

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
      top: styles?.marginTop || 40, 
      right: styles?.marginRight || 100, 
      bottom: styles?.marginBottom || 50, 
      left: styles?.marginLeft || 60 
    };
    const innerWidth = resolvedW - margin.left - margin.right;
    const innerHeight = resolvedH - margin.top - margin.bottom;

    const g = svg
      .append("g")
      .attr("transform", `translate(${margin.left},${margin.top})`);

    const xKey = config?.mappings?.x || Object.keys(data[0])[0];
    const yKey = config?.mappings?.y || Object.keys(data[0])[1];
    const groupKey = config?.mappings?.color;

    // Check if X is time or linear
    const isTime = data[0][xKey] instanceof Date || (typeof data[0][xKey] === "string" && !isNaN(Date.parse(data[0][xKey])));
    
    let xScale: any;
    if (isTime) {
      xScale = d3.scaleTime()
        .domain(d3.extent(data, d => new Date(d[xKey])) as [Date, Date])
        .range([0, innerWidth]);
    } else {
      xScale = d3.scaleLinear()
        .domain(d3.extent(data, d => Number(d[xKey])) as [number, number])
        .nice()
        .range([0, innerWidth]);
    }

    const yScale = d3
      .scaleLinear()
      .domain([0, d3.max(data, d => Number(d[yKey])) || 0])
      .nice()
      .range([innerHeight, 0]);

    // Gridlines
    if (config?.showGrid) {
      g.append("g")
        .attr("class", "grid")
        .call(d3.axisLeft(yScale).tickSize(-innerWidth).tickFormat(() => ""))
        .selectAll("line")
        .attr("stroke", "#e5e7eb")
        .attr("stroke-dasharray", "3,3");
    }

    // Axes
    g.append("g")
      .attr("transform", `translate(0,${innerHeight})`)
      .call(d3.axisBottom(xScale))
      .selectAll("text")
      .attr("font-family", "DM Sans, sans-serif")
      .attr("font-size", styles?.fontSize || 12);

    g.append("g")
      .call(d3.axisLeft(yScale))
      .selectAll("text")
      .attr("font-family", "DM Sans, sans-serif")
      .attr("font-size", styles?.fontSize || 12);

    const line = d3.line<any>()
      .curve(d3.curveMonotoneX)
      .x(d => xScale(isTime ? new Date(d[xKey]) : Number(d[xKey])))
      .y(d => yScale(Number(d[yKey])));

    if (groupKey) {
      const grouped = d3.group(data, d => d[groupKey]);
      const colorScale = d3.scaleOrdinal().domain(Array.from(grouped.keys())).range(CATEGORICAL_COLORS);
      
      Array.from(grouped.entries()).forEach(([key, values], i) => {
        g.append("path")
          .datum(values)
          .attr("fill", "none")
          .attr("stroke", colorScale(key) as string)
          .attr("stroke-width", 2)
          .attr("d", line);
      });
    } else {
      g.append("path")
        .datum(data)
        .attr("fill", "none")
        .attr("stroke", "#0D7377")
        .attr("stroke-width", 2)
        .attr("d", line);
    }

    // Title
    if (config?.title) {
      svg
        .append("text")
        .attr("x", resolvedW / 2)
        .attr("y", margin.top / 2)
        .attr("text-anchor", "middle")
        .attr("font-family", "DM Serif Display, serif")
        .attr("font-size", (styles?.fontSize || 12) + 4)
        .attr("fill", "#111")
        .text(config.title);
    }
  }, [data, config, styles, width, height, journalPreset]);

  return <SvgCanvas ref={svgRef} width={width} height={height} journalPreset={journalPreset} />;
}

