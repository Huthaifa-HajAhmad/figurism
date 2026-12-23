"use client";

import React, { useEffect, useRef } from "react";
import * as d3 from "d3";
import { SvgCanvas } from "../SvgCanvas";
import { ChartProps } from "./BarChart";
import { renderAnnotations } from "../annotations/AnnotationRenderer";
import { resolveChartDimensions } from "@/lib/charts/resolve-dimensions";
import { readLabel, readNumber } from "@/lib/charts/values";
import { drawMessage } from "../chart-frame";

/**
 * Calculates accessible text color based on ITU-R BT.709 perceived luminance.
 */
function getContrastTextColor(hexColor: string): string {
  const color = d3.color(hexColor)?.rgb();
  if (!color) return "#ffffff";
  const lum = (0.2126 * color.r + 0.7152 * color.g + 0.0722 * color.b) / 255;
  return lum > 0.55 ? "#1f2937" : "#ffffff";
}

export function CompositionBreakdown({
  data,
  config,
  styles,
  annotations,
  journalPreset,
  width,
  height,
}: ChartProps) {
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    if (!svgRef.current) return;

    const svg = d3.select(svgRef.current);
    // Unconditionally clear canvas on re-renders or empty data
    svg.selectAll("*").remove();

    if (!data || data.length === 0) return;

    const { width: resolvedW, height: resolvedH } = resolveChartDimensions(
      journalPreset,
      width,
      height,
      600,
      450
    );

    // Data keys
    const categoryKey =
      config?.mappings?.category ||
      ("category" in data[0]
        ? "category"
        : "cohort" in data[0]
        ? "cohort"
        : "group" in data[0]
        ? "group"
        : Object.keys(data[0])[0]);

    const segmentKey =
      config?.mappings?.segment ||
      ("segment" in data[0]
        ? "segment"
        : "class" in data[0]
        ? "class"
        : "consequence" in data[0]
        ? "consequence"
        : Object.keys(data[0])[1]);

    const valueKey =
      config?.mappings?.value ||
      ("value" in data[0]
        ? "value"
        : "count" in data[0]
        ? "count"
        : "proportion" in data[0]
        ? "proportion"
        : Object.keys(data[0])[2]);

    // Unique categories and segments preserving encounter order
    const parts = data.flatMap((d) => {
      const category = readLabel(d[categoryKey]);
      const segment = readLabel(d[segmentKey]);
      const value = readNumber(d[valueKey]);
      // A part of a whole cannot be negative.
      return category === null || segment === null || value === null || value < 0 ? [] : [{ category, segment, value }];
    });
    if (parts.length === 0) {
      drawMessage(svg, { width: resolvedW, height: resolvedH }, `Choose another value column: "${valueKey}" has no usable numbers.`);
      return;
    }
    const categories = [...new Set(parts.map((part) => part.category))];
    const segments = [...new Set(parts.map((part) => part.segment))];

    const isNormalized = config?.normalized !== false;

    // Single-pass O(N) aggregation map to avoid row drop and O(C*S*N) bottleneck
    const aggMap = new Map<string, number>();
    for (const { category, segment, value } of parts) {
      const key = `${category}:::${segment}`;
      aggMap.set(key, (aggMap.get(key) || 0) + value);
    }

    interface PivotRow {
      [key: string]: any;
      _category: string;
      _total: number;
    }

    const pivotData: PivotRow[] = categories.map((cat) => {
      const row: PivotRow = { _category: cat, _total: 0 };
      let total = 0;
      segments.forEach((seg) => {
        const val = aggMap.get(`${cat}:::${seg}`) || 0;
        row[seg] = val;
        total += val;
      });
      row._total = total > 0 ? total : 1;

      if (isNormalized) {
        segments.forEach((seg) => {
          row[seg] = (row[seg] / row._total) * 100;
        });
      }
      return row;
    });

    // Layout margins
    const shouldRotate = categories.length > 5 || categories.some((c) => c.length > 8);
    const xRot = styles?.xTickRotation !== undefined ? styles.xTickRotation : (shouldRotate ? -30 : 0);

    const titleText = config?.title || styles?.title;
    // Up to four segments, the legend stands between the title and the plot and always needs this room.
    const legendRoom = segments.length > 1 && segments.length <= 4 ? (titleText ? 72 : 52) : 0;
    const topMargin = Math.max(styles?.marginTop ?? 52, legendRoom);

    const margin = {
      top: topMargin,
      right: styles?.marginRight || (segments.length > 4 ? 135 : 40),
      bottom: styles?.marginBottom || (Math.abs(xRot) > 0 ? 80 : 50),
      left: styles?.marginLeft || 65,
    };

    const innerWidth = resolvedW - margin.left - margin.right;
    const innerHeight = resolvedH - margin.top - margin.bottom;

    const g = svg
      .append("g")
      .attr("transform", `translate(${margin.left},${margin.top})`);

    // Scales
    const xScale = d3
      .scaleBand()
      .domain(categories)
      .range([0, innerWidth])
      .padding(0.35);

    const yMax = isNormalized ? 100 : (d3.max(pivotData, (d) => d._total) || 100);
    const yScale = d3.scaleLinear().domain([0, yMax]).nice().range([innerHeight, 0]);

    // Color Palette
    const palette = styles?.colors || [
      "#0F4D92", // Deep Sapphire
      "#8BCF8B", // Sage Green
      "#E9C46A", // Ochre Gold
      "#B64342", // Rust Red
      "#767676", // Neutral Slate
      "#42949E", // Teal
    ];
    const colorScale = d3.scaleOrdinal<string, string>().domain(segments).range(palette);

    // Gridlines
    if (styles?.showGrid !== false && config?.showGrid !== false) {
      g.append("g")
        .attr("class", "grid")
        .call(
          d3.axisLeft(yScale)
            .tickSize(-innerWidth)
            .tickFormat(() => "")
        )
        .call((grid) => grid.select(".domain").remove())
        .selectAll("line")
        .attr("stroke", styles?.gridColor || "#f3f4f6")
        .attr("stroke-dasharray", "3,3");
    }

    // D3 Stack layout
    const stackGen = d3
      .stack<PivotRow>()
      .keys(segments)
      .value((d, key) => Number(d[key]) || 0);

    const series = stackGen(pivotData);

    // Render stacked bars
    const seriesG = g.append("g").attr("class", "stacked-series");

    series.forEach((layer) => {
      const segName = layer.key;
      const fillColor = colorScale(segName);
      const textColor = getContrastTextColor(fillColor);

      seriesG
        .append("g")
        .attr("fill", fillColor)
        .selectAll("rect")
        .data(layer)
        .join("rect")
        .attr("x", (d) => xScale(d.data._category) || 0)
        .attr("y", (d) => yScale(d[1]))
        .attr("height", (d) => Math.max(0, yScale(d[0]) - yScale(d[1])))
        .attr("width", xScale.bandwidth())
        .attr("stroke", "#ffffff")
        .attr("stroke-width", 0.75)
        .attr("rx", 1);

      // Value percentage text inside segment if segment height is tall enough
      if (styles?.showSegmentLabels !== false) {
        seriesG
          .append("g")
          .selectAll("text")
          .data(layer)
          .join("text")
          .filter((d) => yScale(d[0]) - yScale(d[1]) > 16)
          .attr("x", (d) => (xScale(d.data._category) || 0) + xScale.bandwidth() / 2)
          .attr("y", (d) => (yScale(d[0]) + yScale(d[1])) / 2 + 3.5)
          .attr("text-anchor", "middle")
          .attr("font-family", styles?.fontFamily || "DM Sans, sans-serif")
          .attr("font-size", 9.5)
          .attr("font-weight", "600")
          .attr("fill", textColor)
          .text((d) => {
            const val = d[1] - d[0];
            return isNormalized ? `${Math.round(val)}%` : Math.round(val);
          });
      }
    });

    // Axes
    const xAxis = d3.axisBottom(xScale).tickSizeOuter(0);
    const yAxis = d3
      .axisLeft(yScale)
      .ticks(5)
      .tickFormat((d) => (isNormalized ? `${d}%` : String(d)));

    const xAxisG = g
      .append("g")
      .attr("transform", `translate(0,${innerHeight})`)
      .call(xAxis);

    const xLabels = xAxisG
      .selectAll("text")
      .attr("font-family", styles?.fontFamily || "DM Sans, sans-serif")
      .attr("font-size", styles?.xTickFontSize || styles?.fontSize || 11)
      .attr("fill", styles?.xTickColor || "#374151");

    if (xRot !== 0) {
      xLabels
        .attr("transform", `rotate(${xRot})`)
        .attr("text-anchor", xRot < 0 ? "end" : "start")
        .attr("dx", xRot < 0 ? "-.6em" : ".6em")
        .attr("dy", ".15em");
    }

    const yAxisG = g.append("g").call(yAxis);
    yAxisG
      .selectAll("text")
      .attr("font-family", styles?.fontFamily || "DM Sans, sans-serif")
      .attr("font-size", styles?.yTickFontSize || styles?.fontSize || 11)
      .attr("fill", styles?.yTickColor || "#374151");

    // Axis titles
    const yTitleText =
      styles?.yAxisTitle ||
      config?.yAxisTitle ||
      (isNormalized ? "Proportion (%)" : "Total Count");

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

    const xTitleText = styles?.xAxisTitle || config?.xAxisTitle || "Cohort / Category";
    if (xTitleText) {
      g.append("text")
        .attr("x", innerWidth / 2)
        .attr("y", innerHeight + (Math.abs(xRot) > 0 ? 55 : 38))
        .attr("text-anchor", "middle")
        .attr("font-family", styles?.fontFamily || "DM Sans, sans-serif")
        .attr("font-size", styles?.xAxisFontSize || 12)
        .attr("font-weight", "600")
        .attr("fill", styles?.xAxisColor || "#374151")
        .text(xTitleText);
    }

    // Publication Legend
    if (segments.length > 1) {
      const legendSide = segments.length > 4;

      if (legendSide) {
        // Vertical legend on the right margin
        const legendG = svg
          .append("g")
          .attr("class", "composition-legend")
          .attr("transform", `translate(${resolvedW - margin.right + 14}, ${margin.top})`);

        segments.forEach((segName, i) => {
          const itemG = legendG.append("g").attr("transform", `translate(0, ${i * 20})`);
          itemG
            .append("rect")
            .attr("width", 11)
            .attr("height", 11)
            .attr("rx", 2)
            .attr("fill", colorScale(segName));

          itemG
            .append("text")
            .attr("x", 16)
            .attr("y", 9.5)
            .attr("font-family", styles?.fontFamily || "DM Sans, sans-serif")
            .attr("font-size", 10.5)
            .attr("font-weight", "500")
            .attr("fill", "#374151")
            .text(segName);
        });
      } else {
        // Horizontal top legend placed neatly between title and top spine
        const legendG = svg
          .append("g")
          .attr("class", "composition-legend")
          .attr("transform", `translate(${margin.left}, ${margin.top - 16})`);

        let curX = 0;
        segments.forEach((segName) => {
          legendG
            .append("rect")
            .attr("x", curX)
            .attr("y", -8)
            .attr("width", 11)
            .attr("height", 11)
            .attr("rx", 2)
            .attr("fill", colorScale(segName));

          const textNode = legendG
            .append("text")
            .attr("x", curX + 15)
            .attr("y", 1)
            .attr("font-family", styles?.fontFamily || "DM Sans, sans-serif")
            .attr("font-size", 10.5)
            .attr("font-weight", "500")
            .attr("fill", "#374151")
            .text(segName);

          const len =
            (textNode.node() as SVGTextContentElement | null)?.getComputedTextLength?.() ||
            segName.length * 6.5;
          curX += len + 24;
        });
      }
    }

    // Without this note, a percentage could look complete although a part of the whole is unknown.
    const leftOut = data.length - parts.length;
    if (leftOut > 0) {
      svg
        .append("text")
        .attr("x", resolvedW - 8)
        .attr("y", resolvedH - 6)
        .attr("text-anchor", "end")
        .attr("font-family", styles?.fontFamily || "DM Sans, sans-serif")
        .attr("font-size", 9)
        .attr("fill", "#6B7280")
        .text(`${leftOut} ${leftOut === 1 ? "row" : "rows"} without a usable value ${leftOut === 1 ? "is" : "are"} left out`);
    }

    // Annotations
    renderAnnotations(g, annotations || styles?.annotations, {
      xScale,
      yScale,
      innerWidth,
      innerHeight,
      data,
      xKey: categoryKey,
      yKey: valueKey,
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
    if (titleText) {
      svg
        .append("text")
        .attr("x", resolvedW / 2)
        .attr("y", 24)
        .attr("text-anchor", "middle")
        .attr("font-family", "DM Serif Display, serif")
        .attr("font-size", styles?.titleFontSize || (styles?.fontSize || 12) + 4)
        .attr("font-weight", "600")
        .attr("fill", styles?.titleColor || "#111827")
        .text(titleText);
    }
  }, [data, config, styles, width, height, journalPreset, annotations]);

  return (
    <SvgCanvas
      ref={svgRef}
      width={width}
      height={height}
      journalPreset={journalPreset}
    />
  );
}
