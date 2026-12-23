"use client";

import React, { useEffect, useRef } from "react";
import * as d3 from "d3";
import { SvgCanvas } from "../SvgCanvas";
import { ChartProps } from "./BarChart";
import { resolveChartDimensions } from "@/lib/charts/resolve-dimensions";
import { readNumber } from "@/lib/charts/values";

export function RadarChart({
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
    // Clear canvas unconditionally on any update or empty data transition
    svg.selectAll("*").remove();

    if (!data || data.length === 0) return;

    const { width: resolvedW, height: resolvedH } = resolveChartDimensions(
      journalPreset,
      width,
      height,
      500,
      450
    );

    // Data keys
    const axisKey =
      config?.mappings?.axis ||
      ("axis" in data[0]
        ? "axis"
        : "metric" in data[0]
        ? "metric"
        : Object.keys(data[0])[0]);

    const seriesKey =
      config?.mappings?.series ||
      ("series" in data[0]
        ? "series"
        : "method" in data[0]
        ? "method"
        : "model" in data[0]
        ? "model"
        : Object.keys(data[0])[1]);

    const valueKey =
      config?.mappings?.value ||
      ("value" in data[0]
        ? "value"
        : "score" in data[0]
        ? "score"
        : Object.keys(data[0])[2]);

    // Unique axes and series preserving order of appearance
    const axes: string[] = Array.from(new Set(data.map((d) => String(d[axisKey]))));
    const seriesList: string[] = Array.from(new Set(data.map((d) => String(d[seriesKey]))));

    // Handle degenerate radar plots (< 3 orthogonal metrics)
    if (axes.length < 3) {
      svg
        .append("text")
        .attr("x", resolvedW / 2)
        .attr("y", resolvedH / 2)
        .attr("text-anchor", "middle")
        .attr("font-family", styles?.fontFamily || "DM Sans, sans-serif")
        .attr("font-size", 13)
        .attr("fill", "#6b7280")
        .text("Radar comparison plot requires at least 3 distinct metrics / axes.");
      return;
    }

    // Palette & Styles
    const palette = styles?.colors || [
      "#0F4D92", // Deep Sapphire
      "#8BCF8B", // Sage Green
      "#B64342", // Rust Red
      "#42949E", // Teal
      "#9A4D8E", // Muted Violet
    ];
    const colorScale = d3.scaleOrdinal<string, string>().domain(seriesList).range(palette);

    const levels = config?.axes?.levels || styles?.levels || 5;
    const specifiedMax = config?.axes?.maxValue ?? styles?.maxValue;
    const computedMax =
      d3.max(data, (d) => {
        const raw = Number(d[valueKey]);
        return Number.isFinite(raw) ? raw : 0;
      }) || 1.0;
    // Guard against non-positive or NaN maxValue
    const maxValue = Math.max(0.001, specifiedMax !== undefined && Number.isFinite(Number(specifiedMax)) ? Number(specifiedMax) : Math.max(1.0, computedMax));

    // Layout margins
    const margin = {
      top: styles?.marginTop || 55,
      right: styles?.marginRight || 65,
      bottom: styles?.marginBottom || 65,
      left: styles?.marginLeft || 65,
    };

    const innerWidth = resolvedW - margin.left - margin.right;
    const innerHeight = resolvedH - margin.top - margin.bottom;
    const radius = Math.min(innerWidth, innerHeight) / 2 - 20;
    const center = {
      x: margin.left + innerWidth / 2,
      y: margin.top + innerHeight / 2,
    };

    const g = svg
      .append("g")
      .attr("transform", `translate(${center.x},${center.y})`);

    const angleSlice = (Math.PI * 2) / axes.length;

    // 1. Concentric background grid polygons and level tick labels
    const gridG = g.append("g").attr("class", "grid-levels");

    for (let level = 1; level <= levels; level++) {
      const levelFactor = (radius / levels) * level;
      const levelValue = ((maxValue / levels) * level).toFixed(
        maxValue <= 1 ? 2 : 1
      );

      // Concentric polygon
      const points = axes.map((_, i) => {
        const x = levelFactor * Math.cos(angleSlice * i - Math.PI / 2);
        const y = levelFactor * Math.sin(angleSlice * i - Math.PI / 2);
        return `${x},${y}`;
      });

      gridG
        .append("polygon")
        .attr("points", points.join(" "))
        .attr("fill", level % 2 === 0 ? "#f9fafb" : "#ffffff")
        .attr("stroke", styles?.gridColor || "#e5e7eb")
        .attr("stroke-width", 0.9)
        .attr("stroke-dasharray", styles?.gridStyle === "solid" ? "none" : "2,2");

      // Level text label along the vertical axis (angle = -Math.PI / 2)
      gridG
        .append("text")
        .attr("x", 4)
        .attr("y", -levelFactor + 3)
        .attr("font-family", styles?.fontFamily || "DM Sans, sans-serif")
        .attr("font-size", 9)
        .attr("fill", "#9ca3af")
        .attr("font-weight", "500")
        .text(levelValue);
    }

    // 2. Radial Axis Spokes & Axis Labels
    const axisG = g.append("g").attr("class", "axis-spokes");

    axes.forEach((axisName, i) => {
      const angle = angleSlice * i - Math.PI / 2;
      const xEnd = radius * Math.cos(angle);
      const yEnd = radius * Math.sin(angle);

      // Spoke line
      axisG
        .append("line")
        .attr("x1", 0)
        .attr("y1", 0)
        .attr("x2", xEnd)
        .attr("y2", yEnd)
        .attr("stroke", "#d1d5db")
        .attr("stroke-width", 1.2);

      // Axis label position
      const labelRadius = radius + 18;
      const xLabel = labelRadius * Math.cos(angle);
      const yLabel = labelRadius * Math.sin(angle);

      // Smart alignment based on position around circle
      const cosVal = Math.cos(angle);
      const sinVal = Math.sin(angle);
      let textAnchor = "middle";
      if (Math.abs(cosVal) > 0.3) {
        textAnchor = cosVal > 0 ? "start" : "end";
      }

      let dominantBaseline = "middle";
      if (Math.abs(sinVal) > 0.8) {
        dominantBaseline = sinVal > 0 ? "hanging" : "baseline";
      }

      axisG
        .append("text")
        .attr("x", xLabel)
        .attr("y", yLabel)
        .attr("text-anchor", textAnchor)
        .attr("dominant-baseline", dominantBaseline)
        .attr("font-family", styles?.fontFamily || "DM Sans, sans-serif")
        .attr("font-size", styles?.fontSize ? styles.fontSize : 11)
        .attr("font-weight", "600")
        .attr("fill", styles?.axisColor || "#1f2937")
        .text(axisName);
    });

    // 3. Series Polygons with Defensive NaN Sanitization
    const radarLine = d3
      .lineRadial<{ radius: number; axis: number }>()
      .radius((d) => d.radius)
      .angle((d) => d.axis * angleSlice)
      .curve(d3.curveLinearClosed);

    const seriesG = g.append("g").attr("class", "radar-series");

    seriesList.forEach((seriesName) => {
      const seriesColor = colorScale(seriesName);
      const seriesRows = data.filter((d) => String(d[seriesKey]) === seriesName);

      // A missing value is left out: a point in the centre would look like a measured 0
      const valueMap = new Map<string, number>();
      for (const row of seriesRows) {
        const value = readNumber(row[valueKey]);
        if (value !== null) valueMap.set(String(row[axisKey]), value);
      }
      if (valueMap.size === 0) return;

      // Map values for each axis in order
      const radii = axes.map((axisName) => {
        const val = valueMap.get(axisName);
        if (val === undefined) return null;
        const normalized = Math.max(0, Math.min(1.0, val / maxValue));
        return normalized * radius;
      });

      // Polygon path
      seriesG
        .append("path")
        .datum(radii.flatMap((radius, axis) => (radius === null ? [] : [{ radius, axis }])))
        .attr("d", radarLine)
        .attr("fill", seriesColor)
        .attr("fill-opacity", 0.22)
        .attr("stroke", seriesColor)
        .attr("stroke-width", 2.2);

      // Vertex dots
      radii.forEach((dotRadius, i) => {
        if (dotRadius === null) return;
        const angle = angleSlice * i - Math.PI / 2;
        const x = dotRadius * Math.cos(angle);
        const y = dotRadius * Math.sin(angle);

        seriesG
          .append("circle")
          .attr("cx", Number.isFinite(x) ? x : 0)
          .attr("cy", Number.isFinite(y) ? y : 0)
          .attr("r", 3.5)
          .attr("fill", seriesColor)
          .attr("stroke", "#ffffff")
          .attr("stroke-width", 1.5);
      });
    });

    // 4. Adaptive Multi-Row Publication Legend
    if (seriesList.length > 1) {
      const legendG = svg.append("g").attr("class", "radar-legend");
      const maxLegendWidth = resolvedW - margin.left - margin.right;
      const rowHeight = 18;
      let curX = 0;
      let curY = 0;

      const itemsG = legendG.append("g");
      seriesList.forEach((seriesName) => {
        const color = colorScale(seriesName);
        const approxItemWidth = seriesName.length * 7.5 + 24;

        if (curX + approxItemWidth > maxLegendWidth && curX > 0) {
          curX = 0;
          curY += rowHeight;
        }

        const itemG = itemsG.append("g").attr("transform", `translate(${curX}, ${curY})`);
        itemG
          .append("rect")
          .attr("x", 0)
          .attr("y", 0)
          .attr("width", 12)
          .attr("height", 12)
          .attr("rx", 2)
          .attr("fill", color);

        itemG
          .append("text")
          .attr("x", 16)
          .attr("y", 10)
          .attr("font-family", styles?.fontFamily || "DM Sans, sans-serif")
          .attr("font-size", 11)
          .attr("font-weight", "500")
          .attr("fill", "#374151")
          .text(seriesName);

        curX += approxItemWidth + 16;
      });

      const totalLegendHeight = curY + rowHeight;
      legendG.attr(
        "transform",
        `translate(${margin.left}, ${resolvedH - totalLegendHeight - 6})`
      );
    }

    // 5. Scientific Panel Letter (e.g. "(A)")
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

    // 6. Title
    const titleText = config?.title || styles?.title;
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

    // Note: Polar plots do not directly map standard Cartesian annotation brackets.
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
