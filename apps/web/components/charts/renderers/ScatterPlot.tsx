"use client";

import React, { useEffect, useRef } from "react";
import * as d3 from "d3";
import { SvgCanvas } from "../SvgCanvas";
import { ChartProps } from "./BarChart";
import { renderAnnotations } from "../annotations/AnnotationRenderer";

import { resolveChartDimensions } from "@/lib/charts/resolve-dimensions";

export function ScatterPlot({ data, config, styles, annotations, journalPreset, width, height }: ChartProps) {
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

    const xTickRot = styles?.xTickRotation || 0;
    const margin = { 
      top: styles?.marginTop || 45, 
      right: styles?.marginRight || 30, 
      bottom: styles?.marginBottom || (xTickRot !== 0 ? 70 : 50), 
      left: styles?.marginLeft || 65 
    };
    const innerWidth = resolvedW - margin.left - margin.right;
    const innerHeight = resolvedH - margin.top - margin.bottom;

    const g = svg
      .append("g")
      .attr("transform", `translate(${margin.left},${margin.top})`);

    const xKey = config?.mappings?.x || Object.keys(data[0])[0];
    const yKey = config?.mappings?.y || Object.keys(data[0])[1];

    const xScale = d3
      .scaleLinear()
      .domain(d3.extent(data, (d) => Number(d[xKey])) as [number, number])
      .nice()
      .range([0, innerWidth]);

    const yScale = d3
      .scaleLinear()
      .domain(d3.extent(data, (d) => Number(d[yKey])) as [number, number])
      .nice()
      .range([innerHeight, 0]);

    // Gridlines
    if (styles?.showGrid !== false && config?.showGrid !== false) {
      g.append("g")
        .attr("class", "grid")
        .call(d3.axisLeft(yScale).tickSize(-innerWidth).tickFormat(() => ""))
        .selectAll("line")
        .attr("stroke", styles?.gridColor || "#e5e7eb")
        .attr("stroke-dasharray", styles?.gridStyle === 'solid' ? "none" : "3,3");
        
      g.append("g")
        .attr("class", "grid")
        .attr("transform", `translate(0,${innerHeight})`)
        .call(d3.axisBottom(xScale).tickSize(-innerHeight).tickFormat(() => ""))
        .selectAll("line")
        .attr("stroke", styles?.gridColor || "#e5e7eb")
        .attr("stroke-dasharray", styles?.gridStyle === 'solid' ? "none" : "3,3");
    }

    // Threshold / Reference Lines
    if (styles?.showThresholds) {
      if (styles?.thresholdY !== undefined) {
        const ty = yScale(styles.thresholdY);
        g.append("line")
          .attr("x1", 0).attr("x2", innerWidth)
          .attr("y1", ty).attr("y2", ty)
          .attr("stroke", styles?.thresholdColor || "#EF4444")
          .attr("stroke-dasharray", "4,4");
      }
      if (styles?.thresholdX !== undefined) {
        const tx = xScale(styles.thresholdX);
        g.append("line")
          .attr("x1", tx).attr("x2", tx)
          .attr("y1", 0).attr("y2", innerHeight)
          .attr("stroke", styles?.thresholdColor || "#EF4444")
          .attr("stroke-dasharray", "4,4");
      }
    }

    // X Axis
    const xAxisG = g.append("g")
      .attr("transform", `translate(0,${innerHeight})`)
      .call(d3.axisBottom(xScale));

    const xLabels = xAxisG.selectAll("text")
      .attr("font-family", styles?.fontFamily || "DM Sans, sans-serif")
      .attr("font-size", styles?.xTickFontSize || styles?.fontSize || 11)
      .attr("fill", styles?.xTickColor || "#4B5563");

    if (xTickRot !== 0) {
      xLabels
        .attr("transform", `rotate(${xTickRot})`)
        .attr("text-anchor", xTickRot < 0 ? "end" : "start")
        .attr("dx", xTickRot < 0 ? "-.8em" : ".8em")
        .attr("dy", ".15em");
    }

    // X Axis Title
    const xTitleText = styles?.xAxisTitle || config?.xAxisTitle || xKey;
    g.append("text")
      .attr("x", innerWidth / 2)
      .attr("y", innerHeight + (xTickRot !== 0 ? 55 : 38))
      .attr("text-anchor", "middle")
      .attr("font-family", styles?.fontFamily || "DM Sans, sans-serif")
      .attr("font-size", styles?.xAxisFontSize || 12)
      .attr("font-weight", "600")
      .attr("fill", styles?.xAxisColor || "#374151")
      .text(xTitleText);

    // Y Axis
    const yAxisG = g.append("g")
      .call(d3.axisLeft(yScale));

    yAxisG.selectAll("text")
      .attr("font-family", styles?.fontFamily || "DM Sans, sans-serif")
      .attr("font-size", styles?.yTickFontSize || styles?.fontSize || 11)
      .attr("fill", styles?.yTickColor || "#4B5563");

    // Y Axis Title
    const yTitleText = styles?.yAxisTitle || config?.yAxisTitle || yKey;
    g.append("text")
      .attr("transform", "rotate(-90)")
      .attr("x", -innerHeight / 2)
      .attr("y", -margin.left + 18)
      .attr("text-anchor", "middle")
      .attr("font-family", styles?.fontFamily || "DM Sans, sans-serif")
      .attr("font-size", styles?.yAxisFontSize || 12)
      .attr("font-weight", "600")
      .attr("fill", styles?.yAxisColor || "#374151")
      .text(yTitleText);

    const primaryColor = styles?.colors?.[0] || "#0D7377";
    const ptRadius = styles?.pointRadius !== undefined ? styles.pointRadius : 4;
    const ptOpacity = styles?.pointOpacity !== undefined ? styles.pointOpacity : 0.8;

    g.selectAll("circle")
      .data(data)
      .join("circle")
      .attr("cx", (d) => xScale(Number(d[xKey])))
      .attr("cy", (d) => yScale(Number(d[yKey])))
      .attr("r", ptRadius)
      .attr("fill", primaryColor)
      .attr("opacity", ptOpacity)
      .attr("stroke", primaryColor);

    // Scientific Annotations (Callouts, Regions, Text)
    renderAnnotations(g, annotations || styles?.annotations, {
      xScale,
      yScale,
      innerWidth,
      innerHeight,
      data,
      xKey,
      yKey,
    });

    // Scientific Panel Letter (e.g. "(A)")
    if (styles?.panelLetter) {
      svg
        .append("text")
        .attr("x", 16)
        .attr("y", 26)
        .attr("font-family", "DM Serif Display, serif")
        .attr("font-size", 18)
        .attr("font-weight", "bold")
        .attr("fill", "#111827")
        .text(styles.panelLetter);
    }

    // Title
    const titleText = config?.title || styles?.title;
    if (titleText) {
      svg
        .append("text")
        .attr("x", resolvedW / 2)
        .attr("y", margin.top / 2 + 5)
        .attr("text-anchor", "middle")
        .attr("font-family", "DM Serif Display, serif")
        .attr("font-size", styles?.titleFontSize || ((styles?.fontSize || 12) + 4))
        .attr("fill", styles?.titleColor || "#111827")
        .text(titleText);
    }
  }, [data, config, styles, width, height, annotations, journalPreset]);

  return <SvgCanvas ref={svgRef} width={width} height={height} journalPreset={journalPreset} />;
}

