import React, { Suspense, useMemo } from "react";
import { isChartType, type ChartType } from "@/lib/charts/chart-kind";
import { describeChart, nameChart } from "@/lib/charts/describe-chart";
import { ChartDescription } from "./chart-description";
import type { ChartProps } from "./renderers/BarChart";

/** Every chart loads its own code when it is first drawn. The type makes sure that no chart type is missing here. */
const RENDERERS: Record<ChartType, React.ComponentType<ChartProps>> = {
  "bar-chart": React.lazy(() => import("./renderers/BarChart").then((m) => ({ default: m.BarChart }))),
  "box-plot": React.lazy(() => import("./renderers/BoxPlot").then((m) => ({ default: m.BoxPlot }))),
  "violin-plot": React.lazy(() => import("./renderers/ViolinPlot").then((m) => ({ default: m.ViolinPlot }))),
  "scatter-plot": React.lazy(() => import("./renderers/ScatterPlot").then((m) => ({ default: m.ScatterPlot }))),
  "line-chart": React.lazy(() => import("./renderers/LineChart").then((m) => ({ default: m.LineChart }))),
  "radar-comparison": React.lazy(() => import("./renderers/RadarChart").then((m) => ({ default: m.RadarChart }))),
  "composition-breakdown": React.lazy(() => import("./renderers/CompositionBreakdown").then((m) => ({ default: m.CompositionBreakdown }))),
  heatmap: React.lazy(() => import("./renderers/Heatmap").then((m) => ({ default: m.Heatmap }))),
  "volcano-plot": React.lazy(() => import("./renderers/VolcanoPlot").then((m) => ({ default: m.VolcanoPlot }))),
  "kaplan-meier": React.lazy(() => import("./renderers/KaplanMeier").then((m) => ({ default: m.KaplanMeier }))),
  "forest-plot": React.lazy(() => import("./renderers/ForestPlot").then((m) => ({ default: m.ForestPlot }))),
  "roc-curve": React.lazy(() => import("./renderers/RocCurve").then((m) => ({ default: m.RocCurve }))),
  "manhattan-plot": React.lazy(() => import("./renderers/ManhattanPlot").then((m) => ({ default: m.ManhattanPlot }))),
  "pedigree-tree": React.lazy(() => import("./renderers/PedigreeTree").then((m) => ({ default: m.PedigreeTree }))),
  "mutation-lollipop": React.lazy(() => import("./renderers/MutationLollipop").then((m) => ({ default: m.MutationLollipop }))),
  "embedding-plot": React.lazy(() => import("./renderers/EmbeddingPlot").then((m) => ({ default: m.EmbeddingPlot }))),
  "enrichment-dot-plot": React.lazy(() => import("./renderers/EnrichmentDotPlot").then((m) => ({ default: m.EnrichmentDotPlot }))),
  oncoprint: React.lazy(() => import("./renderers/Oncoprint").then((m) => ({ default: m.Oncoprint }))),
  "upset-plot": React.lazy(() => import("./renderers/UpsetPlot").then((m) => ({ default: m.UpsetPlot }))),
};

export interface ChartRendererProps {
  templateId: string;
  data: any[];
  config: any;
  styles?: any;
  annotations?: any[];
  journalPreset?: string;
  width?: number;
  height?: number;
}

export function ChartRenderer({ templateId, data, config, styles, annotations, journalPreset, width, height }: ChartRendererProps) {
  const description = useMemo(
    () => ({ name: nameChart(templateId, config?.title), description: describeChart(templateId, data ?? [], config ?? {}) }),
    [templateId, data, config]
  );
  const isCut = Boolean(config?.isCut);
  const rowCount = data?.length ?? 0;
  const chartStyles = useMemo(
    () => (isCut ? { ...styles, dataNote: `Only the first ${rowCount.toLocaleString("en-US")} rows of the file are used` } : styles),
    [styles, isCut, rowCount]
  );
  if (!data || data.length === 0) {
    return <div className="flex items-center justify-center h-full w-full bg-canvas text-text-secondary">No data available</div>;
  }

  if (!isChartType(templateId)) {
    return <div className="flex items-center justify-center h-full w-full text-error p-8">Unsupported chart type: {templateId}</div>;
  }
  const Chart = RENDERERS[templateId];

  return (
    <ChartDescription.Provider value={description}>
      <Suspense fallback={<div className="flex items-center justify-center h-full w-full bg-canvas text-text-secondary">Loading chart...</div>}>
        <Chart data={data} config={config} styles={chartStyles} annotations={annotations || styles?.annotations} journalPreset={journalPreset} width={width} height={height} />
      </Suspense>
    </ChartDescription.Provider>
  );
}
