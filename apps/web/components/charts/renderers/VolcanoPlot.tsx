"use client";

import React, { useEffect, useRef } from "react";
import * as d3 from "d3";
import { SvgCanvas } from "../SvgCanvas";
import { renderAnnotations } from "../annotations/AnnotationRenderer";
import { resolveChartDimensions } from "@/lib/charts/resolve-dimensions";

export interface VolcanoPlotProps {
  data: any[];
  config?: any;
  styles?: any;
  annotations?: any[];
  journalPreset?: string;
  width?: number;
  height?: number;
}

export const VolcanoPlot: React.FC<VolcanoPlotProps> = ({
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

    const xTickRot = styles?.xTickRotation || 0;
    const margin = { 
      top: styles?.marginTop || 45, 
      right: styles?.marginRight || 30, 
      bottom: styles?.marginBottom || (xTickRot !== 0 ? 70 : 50), 
      left: styles?.marginLeft || 60 
    };
    const w = resolvedW - margin.left - margin.right;
    const h = resolvedH - margin.top - margin.bottom;

    const g = svg
      .append("g")
      .attr("transform", `translate(${margin.left},${margin.top})`);

    const getX = (d: any) => Number(d.x ?? d.log2FoldChange ?? d.log2fc ?? d.log2_fold_change ?? Object.values(d)[0] ?? 0);
    const getY = (d: any) => {
      if (d.y !== undefined && Number(d.y) > 0 && Number(d.y) < 1) {
        return -Math.log10(Math.max(Number(d.y), 1e-300));
      }
      if (d.y !== undefined) return Number(d.y);
      const pv = Number(d.padj ?? d.pvalue ?? d.pval ?? d.p_value ?? 1);
      return -Math.log10(Math.max(pv, 1e-300));
    };
    const getLabel = (d: any) => String(d.label ?? d.gene_symbol ?? d.gene_name ?? d.gene ?? d.symbol ?? '');

    const xExtent = d3.extent(data, getX) as [number, number];
    const maxAbsX = Math.max(Math.abs(xExtent[0] || 0), Math.abs(xExtent[1] || 0), 2);
    
    const x = d3.scaleLinear()
      .domain([-maxAbsX, maxAbsX])
      .nice()
      .range([0, w]);

    const maxY = d3.max(data, getY) || 10;
    const y = d3.scaleLinear()
      .domain([0, maxY])
      .nice()
      .range([h, 0]);

    // Optional Gridlines
    if (styles?.showGrid) {
      g.append("g")
        .attr("class", "grid")
        .call(
          d3.axisLeft(y)
            .tickSize(-w)
            .tickFormat(() => "")
        )
        .selectAll("line")
        .attr("stroke", styles?.gridColor || "#E5E7EB")
        .attr("stroke-dasharray", styles?.gridStyle === 'solid' ? "none" : "3,3");
    }

    // X Axis
    const xAxisG = g.append("g")
      .attr("transform", `translate(0,${h})`)
      .call(d3.axisBottom(x));

    const xLabels = xAxisG.selectAll("text")
      .attr("font-family", styles?.fontFamily || "DM Sans, sans-serif")
      .attr("font-size", styles?.xTickFontSize || 11)
      .attr("fill", styles?.xTickColor || "#4B5563");

    if (xTickRot !== 0) {
      xLabels
        .attr("transform", `rotate(${xTickRot})`)
        .attr("text-anchor", xTickRot < 0 ? "end" : "start")
        .attr("dx", xTickRot < 0 ? "-.8em" : ".8em")
        .attr("dy", ".15em");
    }

    // X Axis Title
    const xTitleText = styles?.xAxisTitle || config?.xAxisTitle || "log2(Fold Change)";
    g.append("text")
      .attr("x", w / 2)
      .attr("y", h + (xTickRot !== 0 ? 55 : 38))
      .attr("fill", styles?.xAxisColor || "#1A1918")
      .attr("font-family", styles?.fontFamily || "DM Sans, sans-serif")
      .attr("font-size", styles?.xAxisFontSize || 12)
      .attr("font-weight", "600")
      .attr("text-anchor", "middle")
      .text(xTitleText);

    // Y Axis
    const yAxisG = g.append("g")
      .call(d3.axisLeft(y));

    yAxisG.selectAll("text")
      .attr("font-family", styles?.fontFamily || "DM Sans, sans-serif")
      .attr("font-size", styles?.yTickFontSize || 11)
      .attr("fill", styles?.yTickColor || "#4B5563");

    // Y Axis Title
    const yTitleText = styles?.yAxisTitle || config?.yAxisTitle || "-log10(p-value)";
    g.append("text")
      .attr("transform", "rotate(-90)")
      .attr("x", -h / 2)
      .attr("y", -margin.left + 18)
      .attr("fill", styles?.yAxisColor || "#1A1918")
      .attr("font-family", styles?.fontFamily || "DM Sans, sans-serif")
      .attr("font-size", styles?.yAxisFontSize || 12)
      .attr("font-weight", "600")
      .attr("text-anchor", "middle")
      .text(yTitleText);

    // Threshold lines
    const pValueThresh = styles?.thresholdY !== undefined ? styles.thresholdY : -Math.log10(0.05);
    const fcThresh = styles?.thresholdX !== undefined ? styles.thresholdX : 1.0;
    const threshColor = styles?.thresholdColor || "#9C9890";

    g.append("line")
      .attr("x1", 0).attr("x2", w)
      .attr("y1", y(pValueThresh)).attr("y2", y(pValueThresh))
      .attr("stroke", threshColor).attr("stroke-dasharray", "4,4");

    g.append("line")
      .attr("x1", x(fcThresh)).attr("x2", x(fcThresh))
      .attr("y1", 0).attr("y2", h)
      .attr("stroke", threshColor).attr("stroke-dasharray", "4,4");

    g.append("line")
      .attr("x1", x(-fcThresh)).attr("x2", x(-fcThresh))
      .attr("y1", 0).attr("y2", h)
      .attr("stroke", threshColor).attr("stroke-dasharray", "4,4");

    const ptRadius = styles?.pointRadius || 4;
    const ptOpacity = styles?.pointOpacity !== undefined ? styles.pointOpacity : 0.85;

    const upColor = styles?.colors?.[1] || "#E07A5F";
    const downColor = styles?.colors?.[0] || "#0D7377";
    const neutralColor = "#BDC3C7";

    g.selectAll("circle")
      .data(data)
      .enter()
      .append("circle")
      .attr("cx", d => x(getX(d)))
      .attr("cy", d => y(getY(d)))
      .attr("r", ptRadius)
      .attr("opacity", ptOpacity)
      .attr("fill", d => {
        const p = getY(d);
        const fc = getX(d);
        if (p < pValueThresh) return neutralColor;
        if (fc > fcThresh) return upColor; // upregulated
        if (fc < -fcThresh) return downColor; // downregulated
        return neutralColor;
      });

    // Scientific Annotations (Callouts, Regions, Text)
    const effectiveAnnotations = annotations || styles?.annotations;
    if (effectiveAnnotations && effectiveAnnotations.length > 0) {
      renderAnnotations(g, effectiveAnnotations, {
        xScale: x,
        yScale: y,
        innerWidth: w,
        innerHeight: h,
        data,
        xKey: config?.mappings?.x || "log2FoldChange",
        yKey: config?.mappings?.y || "padj",
        labelKey: config?.mappings?.label || "gene_symbol",
      });
    } else {
      // Default top significant gene callouts
      const top5 = [...data].filter(d => getLabel(d) !== '').sort((a, b) => {
        return getY(b) - getY(a);
      }).slice(0, 5);

      top5.forEach(d => {
        const lbl = getLabel(d);
        if (!lbl) return;
        const cx = x(getX(d));
        const cy = y(getY(d));
        
        g.append("line")
          .attr("x1", cx).attr("x2", cx + 12)
          .attr("y1", cy).attr("y2", cy - 12)
          .attr("stroke", "#6B6860");
          
        g.append("text")
          .attr("x", cx + 14)
          .attr("y", cy - 14)
          .text(lbl)
          .attr("font-family", styles?.fontFamily || "DM Sans, sans-serif")
          .attr("font-size", "11px")
          .attr("font-weight", "500")
          .attr("fill", "#1A1918");
      });
    }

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
        .attr("font-size", styles?.titleFontSize || 16)
        .attr("fill", styles?.titleColor || "#111827")
        .text(titleText);
    }
      
  }, [data, config, styles, annotations, journalPreset, width, height]);

  return <SvgCanvas ref={svgRef} width={width} height={height} journalPreset={journalPreset} />;
};
