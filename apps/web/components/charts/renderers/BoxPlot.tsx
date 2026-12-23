"use client";

import React, { useEffect, useRef } from "react";
import * as d3 from "d3";
import { SvgCanvas } from "../SvgCanvas";
import { ChartProps } from "./BarChart";
import { renderAnnotations } from "../annotations/AnnotationRenderer";

import { resolveChartDimensions } from "@/lib/charts/resolve-dimensions";

export function BoxPlot({ data, config, styles, annotations, journalPreset, width, height }: ChartProps) {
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

    // Group data by X
    const grouped = d3.group(data, d => d[xKey]);
    const boxData = Array.from(grouped, ([key, values]) => {
      const yValues = values.map(d => Number(d[yKey])).sort(d3.ascending);
      const q1 = d3.quantile(yValues, 0.25) || 0;
      const median = d3.quantile(yValues, 0.5) || 0;
      const q3 = d3.quantile(yValues, 0.75) || 0;
      const iqr = q3 - q1;
      const min = Math.max(d3.min(yValues) || 0, q1 - 1.5 * iqr);
      const max = Math.min(d3.max(yValues) || 0, q3 + 1.5 * iqr);
      const outliers = yValues.filter(v => v < min || v > max);
      return { key, q1, median, q3, iqr, min, max, outliers };
    });

    const shouldRotateLabels = boxData.length > 5 || boxData.some((d) => String(d.key || '').length > 5);
    const xTickRot = styles?.xTickRotation !== undefined 
      ? styles.xTickRotation 
      : (shouldRotateLabels ? -35 : 0);

    const margin = { 
      top: styles?.marginTop || 45, 
      right: styles?.marginRight || 30, 
      bottom: styles?.marginBottom || (Math.abs(xTickRot) > 0 ? 80 : 50), 
      left: styles?.marginLeft || 65 
    };

    const innerWidth = resolvedW - margin.left - margin.right;
    const innerHeight = resolvedH - margin.top - margin.bottom;

    const g = svg
      .append("g")
      .attr("transform", `translate(${margin.left},${margin.top})`);

    const xScale = d3.scaleBand()
      .domain(boxData.map(d => d.key))
      .range([0, innerWidth])
      .paddingInner(1)
      .paddingOuter(0.5);

    const minDomain = d3.min(boxData, d => d.min) || 0;
    const maxDomain = d3.max(boxData, d => d.max) || 0;

    const yScale = d3.scaleLinear()
      .domain([minDomain, maxDomain])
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
    }

    // Threshold / Reference Line
    if (styles?.showThresholds && styles?.thresholdY !== undefined) {
      const threshY = yScale(styles.thresholdY);
      g.append("line")
        .attr("x1", 0).attr("x2", innerWidth)
        .attr("y1", threshY).attr("y2", threshY)
        .attr("stroke", styles.thresholdColor || "#EF4444")
        .attr("stroke-width", 1.5)
        .attr("stroke-dasharray", "4,4");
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
      .attr("y", innerHeight + (Math.abs(xTickRot) > 0 ? 55 : 38))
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

    const boxWidth = Math.min(40, Math.max(16, innerWidth / (boxData.length * 2)));
    const paletteColors = styles?.colors || ["#0D7377", "#E07A5F", "#3D405B", "#F4A261", "#2A9D8F"];
    const colorScale = d3.scaleOrdinal().range(paletteColors);
    const boxRadius = styles?.barRadius !== undefined ? styles.barRadius : 2;

    // Boxes and Whiskers
    const boxes = g.selectAll(".box")
      .data(boxData)
      .join("g")
      .attr("transform", d => `translate(${xScale(d.key)},0)`);

    // Vertical lines
    boxes.append("line")
      .attr("x1", 0)
      .attr("x2", 0)
      .attr("y1", d => yScale(d.min))
      .attr("y2", d => yScale(d.max))
      .attr("stroke", "#374151");

    // Box
    boxes.append("rect")
      .attr("x", -boxWidth / 2)
      .attr("y", d => yScale(d.q3))
      .attr("height", d => Math.max(1, yScale(d.q1) - yScale(d.q3)))
      .attr("width", boxWidth)
      .attr("rx", boxRadius)
      .attr("stroke", "#374151")
      .attr("fill", (d, i) => (paletteColors.length > 1 ? colorScale(String(i)) : paletteColors[0]) as string);

    // Median line
    boxes.append("line")
      .attr("x1", -boxWidth / 2)
      .attr("x2", boxWidth / 2)
      .attr("y1", d => yScale(d.median))
      .attr("y2", d => yScale(d.median))
      .attr("stroke", "#fff")
      .attr("stroke-width", 2);

    // Whiskers
    boxes.append("line")
      .attr("x1", -boxWidth / 4)
      .attr("x2", boxWidth / 4)
      .attr("y1", d => yScale(d.min))
      .attr("y2", d => yScale(d.min))
      .attr("stroke", "#111");

    boxes.append("line")
      .attr("x1", -boxWidth / 4)
      .attr("x2", boxWidth / 4)
      .attr("y1", d => yScale(d.max))
      .attr("y2", d => yScale(d.max))
      .attr("stroke", "#111");

    // Outliers
    boxes.selectAll(".outlier")
      .data(d => d.outliers)
      .join("circle")
      .attr("class", "outlier")
      .attr("cx", 0)
      .attr("cy", d => yScale(d))
      .attr("r", 3)
      .attr("fill", "none")
      .attr("stroke", "#111");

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
  }, [data, config, styles, width, height, annotations, journalPreset]);

  return <SvgCanvas ref={svgRef} width={width} height={height} journalPreset={journalPreset} />;
}

