import { useContext, useEffect, useRef } from "react";
import * as d3 from "d3";
import { resolveChartDimensions } from "@/lib/charts/resolve-dimensions";
import { toUnits } from "@/lib/charts/print-scale";
import { ChartDescription } from "./chart-description";
import { describeDrawing } from "./chart-notes";
import type { ChartProps } from "./renderers/BarChart";

export type ChartSvg = d3.Selection<SVGSVGElement, unknown, null, undefined>;
/** Gives the names of the drawn groups when only the drawing knows them, for the text alternative. */
export type DrawChart = (svg: ChartSvg, props: ChartProps, size: { width: number; height: number }) => string[] | void;

/** Draws a chart with D3, in the units of lib/charts/print-scale.ts, and draws it again when the data or a setting changes. */
export function useChart(props: ChartProps, draw: DrawChart, fallbackSize = { width: 600, height: 400 }) {
  const svgRef = useRef<SVGSVGElement>(null);
  const text = useContext(ChartDescription);
  const { data, config, styles, annotations, journalPreset, width, height } = props;

  useEffect(() => {
    if (!svgRef.current || !data || data.length === 0) return;
    const svg = d3.select(svgRef.current);
    svg.selectAll("*").remove();
    const shownAnnotations = annotations ?? styles?.annotations;
    const size = resolveChartDimensions(journalPreset, width, height, fallbackSize.width, fallbackSize.height);
    const drawnGroups = draw(svg, { ...props, annotations: shownAnnotations }, toUnits(size, journalPreset));
    if (text) svg.attr("aria-label", describeDrawing(svgRef.current, text, drawnGroups || undefined));
    // "props" is a new object on every render, so its parts are listed instead.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, config, styles, annotations, journalPreset, width, height, draw, text]);

  return svgRef;
}
