import React, { Suspense, useMemo } from "react";
import { describeChart, nameChart } from "@/lib/charts/describe-chart";
import { ChartDescription } from "./chart-description";

const BarChart = React.lazy(() => import("./renderers/BarChart").then(m => ({ default: m.BarChart })));
const ScatterPlot = React.lazy(() => import("./renderers/ScatterPlot").then(m => ({ default: m.ScatterPlot })));
const LineChart = React.lazy(() => import("./renderers/LineChart").then(m => ({ default: m.LineChart })));
const BoxPlot = React.lazy(() => import("./renderers/BoxPlot").then(m => ({ default: m.BoxPlot })));
const Heatmap = React.lazy(() => import("./renderers/Heatmap").then(m => ({ default: m.Heatmap })));
const VolcanoPlot = React.lazy(() => import("./renderers/VolcanoPlot").then(m => ({ default: m.VolcanoPlot })));
const KaplanMeier = React.lazy(() => import("./renderers/KaplanMeier").then(m => ({ default: m.KaplanMeier })));
const ForestPlot = React.lazy(() => import("./renderers/ForestPlot").then(m => ({ default: m.ForestPlot })));
const RocCurve = React.lazy(() => import("./renderers/RocCurve").then(m => ({ default: m.RocCurve })));
const ManhattanPlot = React.lazy(() => import("./renderers/ManhattanPlot").then(m => ({ default: m.ManhattanPlot })));
const ViolinPlot = React.lazy(() => import("./renderers/ViolinPlot").then(m => ({ default: m.ViolinPlot })));
const PedigreeTree = React.lazy(() => import("./renderers/PedigreeTree").then(m => ({ default: m.PedigreeTree })));
const MutationLollipop = React.lazy(() => import("./renderers/MutationLollipop").then(m => ({ default: m.MutationLollipop })));
const RadarChart = React.lazy(() => import("./renderers/RadarChart").then(m => ({ default: m.RadarChart })));
const EmbeddingPlot = React.lazy(() => import("./renderers/EmbeddingPlot").then(m => ({ default: m.EmbeddingPlot })));
const EnrichmentDotPlot = React.lazy(() => import("./renderers/EnrichmentDotPlot").then(m => ({ default: m.EnrichmentDotPlot })));
const Oncoprint = React.lazy(() => import("./renderers/Oncoprint").then(m => ({ default: m.Oncoprint })));
const UpsetPlot = React.lazy(() => import("./renderers/UpsetPlot").then(m => ({ default: m.UpsetPlot })));
const CompositionBreakdown = React.lazy(() => import("./renderers/CompositionBreakdown").then(m => ({ default: m.CompositionBreakdown })));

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

  const effectiveAnnotations = annotations || styles?.annotations;

  const renderChart = () => {
    switch (templateId) {
      case "bar":
      case "bar-chart":
        return <BarChart data={data} config={config} styles={chartStyles} annotations={effectiveAnnotations} journalPreset={journalPreset} width={width} height={height} />;
      case "scatter":
      case "scatter-plot":
        return <ScatterPlot data={data} config={config} styles={chartStyles} annotations={effectiveAnnotations} journalPreset={journalPreset} width={width} height={height} />;
      case "volcano-plot":
        return <VolcanoPlot data={data} config={config} styles={chartStyles} annotations={effectiveAnnotations} journalPreset={journalPreset} width={width} height={height} />;
      case "kaplan-meier":
        return <KaplanMeier data={data} config={config} styles={chartStyles} annotations={effectiveAnnotations} journalPreset={journalPreset} width={width} height={height} />;
      case "forest-plot":
        return <ForestPlot data={data} config={config} styles={chartStyles} annotations={effectiveAnnotations} journalPreset={journalPreset} width={width} height={height} />;
      case "roc-curve":
        return <RocCurve data={data} config={config} styles={chartStyles} annotations={effectiveAnnotations} journalPreset={journalPreset} width={width} height={height} />;
      case "manhattan-plot":
        return <ManhattanPlot data={data} config={config} styles={chartStyles} annotations={effectiveAnnotations} journalPreset={journalPreset} width={width} height={height} />;
      case "violin-plot":
        return <ViolinPlot data={data} config={config} styles={chartStyles} annotations={effectiveAnnotations} journalPreset={journalPreset} width={width} height={height} />;
      case "line":
      case "line-chart":
        return <LineChart data={data} config={config} styles={chartStyles} annotations={effectiveAnnotations} journalPreset={journalPreset} width={width} height={height} />;
      case "boxplot":
      case "box-plot":
        return <BoxPlot data={data} config={config} styles={chartStyles} annotations={effectiveAnnotations} journalPreset={journalPreset} width={width} height={height} />;
      case "heatmap":
      case "clustered-heatmap":
        return <Heatmap data={data} config={config} styles={chartStyles} annotations={effectiveAnnotations} journalPreset={journalPreset} width={width} height={height} />;
      case "pedigree-tree":
      case "pedigree":
        return <PedigreeTree data={data} config={config} styles={chartStyles} annotations={effectiveAnnotations} journalPreset={journalPreset} width={width} height={height} />;
      case "mutation-lollipop":
      case "lollipop":
        return <MutationLollipop data={data} config={config} styles={chartStyles} annotations={effectiveAnnotations} journalPreset={journalPreset} width={width} height={height} />;
      case "radar":
      case "radar-comparison":
        return <RadarChart data={data} config={config} styles={chartStyles} annotations={effectiveAnnotations} journalPreset={journalPreset} width={width} height={height} />;
      case "composition":
      case "composition-breakdown":
        return <CompositionBreakdown data={data} config={config} styles={chartStyles} annotations={effectiveAnnotations} journalPreset={journalPreset} width={width} height={height} />;
      case "embedding-plot":
        return <EmbeddingPlot data={data} config={config} styles={chartStyles} annotations={effectiveAnnotations} journalPreset={journalPreset} width={width} height={height} />;
      case "enrichment-dot-plot":
        return <EnrichmentDotPlot data={data} config={config} styles={chartStyles} annotations={effectiveAnnotations} journalPreset={journalPreset} width={width} height={height} />;
      case "oncoprint":
        return <Oncoprint data={data} config={config} styles={chartStyles} annotations={effectiveAnnotations} journalPreset={journalPreset} width={width} height={height} />;
      case "upset-plot":
        return <UpsetPlot data={data} config={config} styles={chartStyles} annotations={effectiveAnnotations} journalPreset={journalPreset} width={width} height={height} />;
      default:
        return <div className="flex items-center justify-center h-full w-full text-error p-8">Unsupported chart type: {templateId}</div>;
    }
  };

  return (
    <ChartDescription.Provider value={description}>
      <Suspense fallback={<div className="flex items-center justify-center h-full w-full bg-canvas text-text-secondary">Loading chart...</div>}>
        {renderChart()}
      </Suspense>
    </ChartDescription.Provider>
  );
}
