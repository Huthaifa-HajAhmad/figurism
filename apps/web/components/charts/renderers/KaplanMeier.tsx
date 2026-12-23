"use client";

import React, { useEffect, useRef } from "react";
import * as d3 from "d3";
import { SvgCanvas } from "../SvgCanvas";
import { resolveChartDimensions } from "@/lib/charts/resolve-dimensions";

export interface KaplanMeierProps {
  data: any[];
  config?: any;
  styles?: any;
  annotations?: any[];
  journalPreset?: string;
  width?: number;
  height?: number;
}

export const KaplanMeier: React.FC<KaplanMeierProps> = ({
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
      right: styles?.marginRight || 100, 
      bottom: styles?.marginBottom || 50, 
      left: styles?.marginLeft || 55 
    };
    const w = resolvedW - margin.left - margin.right;
    const h = resolvedH - margin.top - margin.bottom;

    const g = svg
      .append("g")
      .attr("transform", `translate(${margin.left},${margin.top})`);
      
    const x = d3.scaleLinear()
      .domain([0, d3.max(data, d => Number(d.time)) || 100])
      .range([0, w]);

    const y = d3.scaleLinear()
      .domain([0, 1])
      .range([h, 0]);

    g.append("g")
      .attr("transform", `translate(0,${h})`)
      .call(d3.axisBottom(x));

    g.append("g")
      .call(d3.axisLeft(y));

    const colorPalette = (styles?.colors && styles.colors.length > 0) 
      ? styles.colors 
      : ["#0D7377", "#E07A5F", "#3D405B", "#8B5CF6"];

    const color = d3.scaleOrdinal().range(colorPalette);
    const groups = Array.from(new Set(data.map(d => String(d.group || "All"))));
    
    groups.forEach((grp, i) => {
        const groupData = data.filter(d => String(d.group || "All") === grp).sort((a,b) => Number(a.time) - Number(b.time));
        
        let surv = 1.0;
        let atRisk = groupData.length;
        const pts: any[] = [{ time: 0, surv: 1.0 }];
        
        groupData.forEach(d => {
            if(d.event === 1 || d.event === "1" || d.event === true || d.event === "died") {
                surv -= (1 / groupData.length);
                pts.push({ time: Number(d.time), surv: Math.max(0, surv) });
            }
            atRisk--;
            
            if(d.event === 0 || d.event === "0" || d.event === false || d.event === "censored") {
                // censor tick '+'
                g.append("line")
                    .attr("x1", x(Number(d.time)) - 3)
                    .attr("x2", x(Number(d.time)) + 3)
                    .attr("y1", y(surv))
                    .attr("y2", y(surv))
                    .attr("stroke", color(grp) as string)
                    .attr("stroke-width", 1.5);
                g.append("line")
                    .attr("x1", x(Number(d.time)))
                    .attr("x2", x(Number(d.time)))
                    .attr("y1", y(surv) - 3)
                    .attr("y2", y(surv) + 3)
                    .attr("stroke", color(grp) as string)
                    .attr("stroke-width", 1.5);
            }
        });
        
        const line = d3.line<any>()
            .curve(d3.curveStepAfter)
            .x(d => x(d.time))
            .y(d => y(d.surv));
            
        g.append("path")
            .datum(pts)
            .attr("fill", "none")
            .attr("stroke", color(grp) as string)
            .attr("stroke-width", styles?.lineWidth || 2)
            .attr("d", line);
            
        g.append("text")
            .attr("x", w + 10)
            .attr("y", i * 20 + 10)
            .text(grp)
            .attr("fill", color(grp) as string)
            .attr("font-size", "11px")
            .attr("font-weight", "500");
    });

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
