"use client";

import React, { useEffect, useRef } from "react";
import * as d3 from "d3";
import { SvgCanvas } from "../SvgCanvas";
import { resolveChartDimensions } from "@/lib/charts/resolve-dimensions";

export interface RocCurveProps {
  data: any[];
  config?: any;
  styles?: any;
  annotations?: any[];
  journalPreset?: string;
  width?: number;
  height?: number;
}

export const RocCurve: React.FC<RocCurveProps> = ({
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

    const fprKey = config?.mappings?.fpr || config?.mappings?.x || "fpr";
    const tprKey = config?.mappings?.tpr || config?.mappings?.y || "tpr";

    const x = d3.scaleLinear().domain([0, 1]).range([0, w]);
    const y = d3.scaleLinear().domain([0, 1]).range([h, 0]);

    g.append("g")
      .attr("transform", `translate(0,${h})`)
      .call(d3.axisBottom(x));

    g.append("g")
      .call(d3.axisLeft(y));
      
    // Diagonal reference line
    g.append("line")
      .attr("x1", x(0)).attr("x2", x(1))
      .attr("y1", y(0)).attr("y2", y(1))
      .attr("stroke", "#9CA3AF").attr("stroke-dasharray", "4,4");

    const sortedData = data.map(d => ({
      fpr: Number(d[fprKey] !== undefined ? d[fprKey] : 0),
      tpr: Number(d[tprKey] !== undefined ? d[tprKey] : 0)
    })).sort((a,b) => a.fpr - b.fpr);

    if (sortedData.length === 0 || sortedData[0].fpr !== 0 || sortedData[0].tpr !== 0) {
      sortedData.unshift({ fpr: 0, tpr: 0 });
    }
    if (sortedData[sortedData.length - 1].fpr !== 1 || sortedData[sortedData.length - 1].tpr !== 1) {
      sortedData.push({ fpr: 1, tpr: 1 });
    }
    
    let auc = 0;
    for(let i = 1; i < sortedData.length; i++) {
      const dx = sortedData[i].fpr - sortedData[i-1].fpr;
      const avgY = (sortedData[i].tpr + sortedData[i-1].tpr) / 2;
      auc += dx * avgY;
    }

    const primaryColor = (styles?.colors && styles.colors[0]) || "#0D7377";
    
    const line = d3.line<any>()
      .x(d => x(d.fpr))
      .y(d => y(d.tpr));
        
    g.append("path")
      .datum(sortedData)
      .attr("fill", "none")
      .attr("stroke", primaryColor)
      .attr("stroke-width", styles?.lineWidth || 2.5)
      .attr("d", line);
        
    g.append("text")
      .attr("x", w - 80)
      .attr("y", h - 20)
      .text(`AUC = ${Math.min(1.0, Math.max(0, auc)).toFixed(2)}`)
      .attr("font-size", "13px")
      .attr("fill", primaryColor)
      .attr("font-weight", "bold");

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
