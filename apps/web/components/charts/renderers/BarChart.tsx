"use client";

import React, { useEffect, useRef } from "react";
import * as d3 from "d3";
import { SvgCanvas } from "../SvgCanvas";
import { renderAnnotations } from "../annotations/AnnotationRenderer";

import { resolveChartDimensions } from "@/lib/charts/resolve-dimensions";

export interface ChartProps {
  data: any[];
  config: any;
  styles?: any;
  annotations?: any[];
  journalPreset?: string;
  width?: number;
  height?: number;
}

export function BarChart({ data, config, styles, annotations, journalPreset, width, height }: ChartProps) {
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

    const xKey = config?.mappings?.x || Object.keys(data[0])[0];
    const yKey = config?.mappings?.y || Object.keys(data[0])[1];

    const shouldRotateLabels = data.length > 5 || data.some((d) => String(d[xKey] || '').length > 5);
    const xTickRot = styles?.xTickRotation !== undefined 
      ? styles.xTickRotation 
      : (shouldRotateLabels ? -35 : 0);

    const margin = { 
      top: styles?.marginTop || 45, 
      right: styles?.marginRight || 25, 
      bottom: styles?.marginBottom || (Math.abs(xTickRot) > 0 ? 80 : 50), 
      left: styles?.marginLeft || 65 
    };

    const innerWidth = resolvedW - margin.left - margin.right;
    const innerHeight = resolvedH - margin.top - margin.bottom;

    const g = svg
      .append("g")
      .attr("transform", `translate(${margin.left},${margin.top})`);

    const xScale = d3
      .scaleBand()
      .domain(data.map((d) => d[xKey]))
      .range([0, innerWidth])
      .padding(0.25);

    const maxYVal = d3.max(data, (d) => Number(d[yKey])) || 0;
    const domainMax = styles?.thresholdY && styles.thresholdY > maxYVal ? styles.thresholdY * 1.15 : maxYVal;

    const yScale = d3
      .scaleLinear()
      .domain([0, domainMax])
      .nice()
      .range([innerHeight, 0]);

    // Gridlines
    if (styles?.showGrid !== false && config?.showGrid !== false) {
      g.append("g")
        .attr("class", "grid")
        .call(
          d3.axisLeft(yScale)
            .tickSize(-innerWidth)
            .tickFormat(() => "")
        )
        .selectAll("line")
        .attr("stroke", styles?.gridColor || "#e5e7eb")
        .attr("stroke-dasharray", styles?.gridStyle === 'solid' ? "none" : "3,3");
    }

    // Reference / Threshold Line
    if (styles?.showThresholds && styles?.thresholdY !== undefined) {
      const threshY = yScale(styles.thresholdY);
      g.append("line")
        .attr("x1", 0)
        .attr("x2", innerWidth)
        .attr("y1", threshY)
        .attr("y2", threshY)
        .attr("stroke", styles.thresholdColor || "#EF4444")
        .attr("stroke-width", 1.5)
        .attr("stroke-dasharray", "4,4");

      g.append("text")
        .attr("x", innerWidth - 5)
        .attr("y", threshY - 4)
        .attr("text-anchor", "end")
        .attr("font-family", "DM Sans, sans-serif")
        .attr("font-size", 10)
        .attr("font-weight", "600")
        .attr("fill", styles.thresholdColor || "#EF4444")
        .text(`Threshold: ${styles.thresholdY}`);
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

    // X Axis Title Label
    const xTitleText = styles?.xAxisTitle || config?.xAxisTitle || xKey;
    if (xTitleText) {
      g.append("text")
        .attr("x", innerWidth / 2)
        .attr("y", innerHeight + (Math.abs(xTickRot) > 0 ? 55 : 38))
        .attr("text-anchor", "middle")
        .attr("font-family", styles?.fontFamily || "DM Sans, sans-serif")
        .attr("font-size", styles?.xAxisFontSize || 12)
        .attr("font-weight", "600")
        .attr("fill", styles?.xAxisColor || "#374151")
        .text(xTitleText);
    }

    // Y Axis
    const yAxisG = g.append("g")
      .call(d3.axisLeft(yScale));

    yAxisG.selectAll("text")
      .attr("font-family", styles?.fontFamily || "DM Sans, sans-serif")
      .attr("font-size", styles?.yTickFontSize || styles?.fontSize || 11)
      .attr("fill", styles?.yTickColor || "#4B5563");

    // Y Axis Title Label
    const yTitleText = styles?.yAxisTitle || config?.yAxisTitle || yKey;
    if (yTitleText) {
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
    }

    // Colors
    const paletteColors = styles?.colors || ["#0D7377", "#E07A5F", "#3D405B", "#F4A261", "#2A9D8F"];
    const colorScale = d3.scaleOrdinal().range(paletteColors);

    // Bars
    const barCornerRadius = styles?.barRadius !== undefined ? styles.barRadius : 3;
    g.selectAll(".bar")
      .data(data)
      .join("rect")
      .attr("class", "bar")
      .attr("x", (d) => xScale(d[xKey]) || 0)
      .attr("y", (d) => yScale(Number(d[yKey])))
      .attr("width", xScale.bandwidth())
      .attr("height", (d) => Math.max(0, innerHeight - yScale(Number(d[yKey]))))
      .attr("rx", barCornerRadius)
      .attr("fill", (d, i) => (paletteColors.length > 1 ? colorScale(String(i)) : paletteColors[0]) as string)
      .attr("opacity", styles?.pointOpacity !== undefined ? styles.pointOpacity : 1);

    // Scientific Annotations (Brackets, Callouts, Labels)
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
  }, [data, config, styles, width, height, journalPreset]);


  return <SvgCanvas ref={svgRef} width={width} height={height} journalPreset={journalPreset} />;
}
