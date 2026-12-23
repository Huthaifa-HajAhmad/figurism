"use client";

import React, { useEffect, useRef } from "react";
import * as d3 from "d3";
import { SvgCanvas } from "../SvgCanvas";
import { ChartProps } from "./BarChart";
import { renderAnnotations } from "../annotations/AnnotationRenderer";

import { resolveChartDimensions } from "@/lib/charts/resolve-dimensions";

interface MutationVariant {
  pos: number;
  count: number;
  hgvsp?: string;
  mutationType: string;
  domain?: string;
}

interface ProteinDomain {
  name: string;
  start: number;
  end: number;
  color: string;
}

const DEFAULT_DOMAINS: ProteinDomain[] = [
  { name: "TAD", start: 1, end: 40, color: "#BFDBFE" },
  { name: "PRD", start: 60, end: 94, color: "#DDD6FE" },
  { name: "DNA-Binding (DBD)", start: 102, end: 292, color: "#FED7AA" },
  { name: "Tetramer (OD)", start: 325, end: 356, color: "#BBF7D0" },
];

const TYPE_COLORS: Record<string, string> = {
  missense: "#0D7377",
  nonsense: "#EF4444",
  "stop-gain": "#EF4444",
  frameshift: "#8B5CF6",
  "in-frame": "#F59E0B",
  indel: "#F59E0B",
  splice: "#EC4899",
  synonymous: "#9CA3AF",
};

export function MutationLollipop({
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
      top: styles?.marginTop || 45,
      right: styles?.marginRight || 40,
      bottom: styles?.marginBottom || 60,
      left: styles?.marginLeft || 60,
    };

    const innerWidth = resolvedW - margin.left - margin.right;
    const innerHeight = resolvedH - margin.top - margin.bottom;

    const g = svg
      .append("g")
      .attr("transform", `translate(${margin.left},${margin.top})`);

    const posKey = config?.mappings?.pos || "pos";
    const countKey = config?.mappings?.count || "count";
    const hgvspKey = config?.mappings?.hgvsp || "hgvsp";
    const typeKey = config?.mappings?.mutation_type || "mutation_type";
    const domainKey = config?.mappings?.domain || "domain";

    // 1. Normalize variants
    const variants: MutationVariant[] = data.map((d: any, idx: number) => {
      const pos = Number(d[posKey] ?? d.position ?? d.aa_pos ?? idx * 25 + 1);
      const count = Number(d[countKey] ?? d.recurrence ?? d.freq ?? 1);
      const hgvsp = d[hgvspKey] || d.protein_change || d.variant || `p.Pos${pos}`;
      const mutationType = String(d[typeKey] || d.type || "missense").toLowerCase();
      const domain = d[domainKey];

      return { pos, count, hgvsp, mutationType, domain };
    });

    const maxPos = Math.max(d3.max(variants, (d) => d.pos) || 393, 393);
    const maxCount = Math.max(d3.max(variants, (d) => d.count) || 10, 5);

    const backboneY = innerHeight - 25;
    const backboneHeight = 16;

    // Scales
    const xScale = d3.scaleLinear().domain([1, maxPos]).range([0, innerWidth]);
    const yScale = d3
      .scaleLinear()
      .domain([0, maxCount * 1.2])
      .range([backboneY - 10, 20]);

    // Draw Background Gridlines
    if (styles?.showGrid !== false) {
      g.append("g")
        .attr("class", "grid")
        .call(
          d3
            .axisLeft(yScale)
            .ticks(5)
            .tickSize(-innerWidth)
            .tickFormat(() => "")
        )
        .selectAll("line")
        .attr("stroke", styles?.gridColor || "#E5E7EB")
        .attr("stroke-dasharray", styles?.gridStyle === "solid" ? "none" : "3,3");
    }

    // 2. Draw Protein Backbone Track
    g.append("rect")
      .attr("x", 0)
      .attr("y", backboneY - backboneHeight / 2)
      .attr("width", innerWidth)
      .attr("height", backboneHeight)
      .attr("rx", 4)
      .attr("fill", "#E5E7EB")
      .attr("stroke", "#9CA3AF")
      .attr("stroke-width", 1.2);

    // 3. Draw Functional Domain Capsules
    const domains = DEFAULT_DOMAINS.filter((d) => d.end <= maxPos + 20);
    domains.forEach((dom) => {
      const dX = xScale(dom.start);
      const dW = Math.max(xScale(dom.end) - dX, 10);

      const domG = g.append("g");

      domG
        .append("rect")
        .attr("x", dX)
        .attr("y", backboneY - (backboneHeight + 4) / 2)
        .attr("width", dW)
        .attr("height", backboneHeight + 4)
        .attr("rx", 5)
        .attr("fill", dom.color)
        .attr("stroke", d3.color(dom.color)?.darker(0.8)?.toString() || "#6B7280")
        .attr("stroke-width", 1.2);

      domG
        .append("text")
        .attr("x", dX + dW / 2)
        .attr("y", backboneY + 3.5)
        .attr("text-anchor", "middle")
        .attr("font-family", "Inter, sans-serif")
        .attr("font-size", 9.5)
        .attr("font-weight", "600")
        .attr("fill", "#1F2937")
        .text(dom.name);
    });

    // 4. Draw Lollipop Pins & Heads
    const radiusScale = d3.scaleSqrt().domain([1, maxCount]).range([4.5, 9.5]);

    variants.forEach((v) => {
      const cx = xScale(v.pos);
      const cy = yScale(v.count);
      const r = radiusScale(v.count);
      const color = TYPE_COLORS[v.mutationType] || "#0D7377";

      // Vertical Pin Stick
      g.append("line")
        .attr("x1", cx)
        .attr("y1", backboneY - backboneHeight / 2)
        .attr("x2", cx)
        .attr("y2", cy)
        .attr("stroke", "#6B7280")
        .attr("stroke-width", 1.5);

      // Lollipop Head
      g.append("circle")
        .attr("cx", cx)
        .attr("cy", cy)
        .attr("r", r)
        .attr("fill", color)
        .attr("stroke", "#FFFFFF")
        .attr("stroke-width", 1.5)
        .attr("class", "cursor-pointer");

      // Hotspot Label for high recurrence (top hits)
      if (v.count >= maxCount * 0.45 && v.hgvsp) {
        g.append("text")
          .attr("x", cx)
          .attr("y", cy - r - 4)
          .attr("text-anchor", "middle")
          .attr("font-family", "ui-monospace, monospace")
          .attr("font-size", 9.5)
          .attr("font-weight", "bold")
          .attr("fill", "#111827")
          .text(v.hgvsp);
      }
    });

    // 5. Axes
    // X Axis
    const xAxis = d3.axisBottom(xScale).ticks(8).tickFormat((d) => `${d} aa`);
    const xAxisG = g
      .append("g")
      .attr("transform", `translate(0, ${backboneY + backboneHeight + 6})`)
      .call(xAxis);

    xAxisG.selectAll("text").attr("font-size", styles?.xTickFontSize || 10.5).attr("fill", styles?.xTickColor || "#4B5563");
    xAxisG.selectAll("line").attr("stroke", "#9CA3AF");

    g.append("text")
      .attr("x", innerWidth / 2)
      .attr("y", innerHeight + 25)
      .attr("text-anchor", "middle")
      .attr("font-family", "Inter, sans-serif")
      .attr("font-size", styles?.xAxisFontSize || 11.5)
      .attr("font-weight", "600")
      .attr("fill", styles?.xAxisColor || "#374151")
      .text(styles?.xAxisTitle || "Amino Acid Position (aa)");

    // Y Axis
    const yAxis = d3.axisLeft(yScale).ticks(5);
    const yAxisG = g.append("g").call(yAxis);
    yAxisG.selectAll("text").attr("font-size", styles?.yTickFontSize || 10.5).attr("fill", styles?.yTickColor || "#4B5563");

    g.append("text")
      .attr("transform", "rotate(-90)")
      .attr("x", -innerHeight / 2)
      .attr("y", -42)
      .attr("text-anchor", "middle")
      .attr("font-family", "Inter, sans-serif")
      .attr("font-size", styles?.yAxisFontSize || 11.5)
      .attr("font-weight", "600")
      .attr("fill", styles?.yAxisColor || "#374151")
      .text(styles?.yAxisTitle || "Mutation Recurrence Count");

    // 6. Mutation Type Legend
    const legendTypes = Array.from(new Set(variants.map((v) => v.mutationType)));
    if (legendTypes.length > 0) {
      const legendG = g.append("g").attr("transform", `translate(${innerWidth - legendTypes.length * 90}, -10)`);

      legendTypes.forEach((t, i) => {
        const itemG = legendG.append("g").attr("transform", `translate(${i * 90}, 0)`);
        itemG
          .append("circle")
          .attr("cx", 0)
          .attr("cy", 0)
          .attr("r", 4.5)
          .attr("fill", TYPE_COLORS[t] || "#0D7377");

        itemG
          .append("text")
          .attr("x", 8)
          .attr("y", 3.5)
          .attr("font-family", "Inter, sans-serif")
          .attr("font-size", 9.5)
          .attr("fill", "#4B5563")
          .text(t.charAt(0).toUpperCase() + t.slice(1));
      });
    }

    // 7. Scientific Annotations
    renderAnnotations(g, annotations || styles?.annotations, {
      xScale,
      yScale,
      innerWidth,
      innerHeight,
      data: variants,
      xKey: "pos",
      yKey: "count",
      labelKey: "hgvsp",
    });

    // 8. Title
    const titleText = config?.title || styles?.title;
    if (titleText) {
      svg
        .append("text")
        .attr("x", resolvedW / 2)
        .attr("y", margin.top / 2 + 5)
        .attr("text-anchor", "middle")
        .attr("font-family", "DM Serif Display, Georgia, serif")
        .attr("font-size", styles?.titleFontSize || 16)
        .attr("font-weight", "bold")
        .attr("fill", styles?.titleColor || "#111827")
        .text(titleText);
    }
  }, [data, config, styles, annotations, journalPreset, width, height]);

  return <SvgCanvas ref={svgRef} width={width} height={height} journalPreset={journalPreset} />;
}
