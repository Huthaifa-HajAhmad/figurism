"use client";

import React, { useMemo } from "react";
import { ChartProps } from "./BarChart";
import { PedigreeCanvas } from "../pedigree/PedigreeCanvas";
import { computeAutoLayout } from "../pedigree/auto-layout";
import type { CanvasData, PedigreeNode, PedigreeEdge } from "../pedigree/types";
import { useDataStore } from "@/stores/data-store";

export function PedigreeTree({
  data,
  config,
  styles,
  annotations,
  journalPreset,
  width,
  height,
}: ChartProps) {
  const storeCanvasData = useDataStore((state) => state.parsedData?.canvasData);

  // Determine whether to use direct Raw CanvasData Passthrough (Channel 1) or Tabular Auto-Layout (Channel 2)
  const canvasData: CanvasData = useMemo(() => {
    // 1. Check if raw canvasData was passed explicitly or in data store
    const explicitCanvas = (data as any)?.canvasData || config?.canvasData || styles?.canvasData || storeCanvasData;
    if (explicitCanvas && Array.isArray(explicitCanvas.nodes) && explicitCanvas.nodes.length > 0) {
      // If store canvas data matches current row count or data is empty/default, use it directly
      if (!data || data.length === 0 || explicitCanvas.nodes.length === data.length) {
        return {
          nodes: explicitCanvas.nodes,
          edges: explicitCanvas.edges || [],
          annotations: explicitCanvas.annotations || (annotations as any) || [],
          settings: explicitCanvas.settings || {},
        };
      }
    }

    // 2. Otherwise, convert tabular data rows into PedigreeNode and compute auto-layout
    if (!data || data.length === 0) {
      return { nodes: [], edges: [], annotations: [] };
    }

    const idKey = config?.mappings?.individualId || "individualId";
    const labelKey = config?.mappings?.label || "label";
    const patKey = config?.mappings?.paternalId || "paternalId";
    const matKey = config?.mappings?.maternalId || "maternalId";
    const sexKey = config?.mappings?.sex || "sex";
    const affKey = config?.mappings?.affected || "affected";
    const carKey = config?.mappings?.carrier || "carrier";
    const decKey = config?.mappings?.deceased || "deceased";
    const probKey = config?.mappings?.proband || "proband";
    const genoKey = config?.mappings?.genotype || "genotype";
    const ageKey = config?.mappings?.age || "age";
    const condKey = config?.mappings?.condition || "condition";

    const nodes: PedigreeNode[] = data.map((d: any, idx: number) => {
      const rawSex = String(d[sexKey] || d.type || d.gender || (idx % 2 === 0 ? "male" : "female")).toLowerCase();
      const sexType: "male" | "female" | "unknown" | "pregnancy" | "sab" =
        rawSex.includes("female") || rawSex === "2" || rawSex === "f"
          ? "female"
          : rawSex.includes("male") || rawSex === "1" || rawSex === "m"
          ? "male"
          : rawSex.includes("preg")
          ? "pregnancy"
          : rawSex.includes("sab") || rawSex.includes("abort")
          ? "sab"
          : "unknown";

      const affVal = d[affKey] ?? d.phenotype;
      const affected = affVal === true || affVal === "true" || affVal === 1 || affVal === "1" || affVal === "affected";
      const carrier = Boolean(d[carKey] ?? d.carrier ?? false);
      const deceased = Boolean(d[decKey] ?? d.deceased ?? false);
      const proband = Boolean(d[probKey] ?? d.proband ?? d.index ?? false);

      const rawId = String(d[idKey] || d.id || `Indiv-${idx + 1}`);
      const rawLabel = String(d[labelKey] || d.label || d.name || rawId);

      const cleanLabel =
        rawLabel.length > 15 && /^[n]?[0-9a-f-]+$/i.test(rawLabel)
          ? rawId.length <= 12
            ? rawId
            : `Indiv-${idx + 1}`
          : rawLabel;

      return {
        id: rawId,
        label: cleanLabel,
        type: sexType,
        paternalId: d[patKey] ? String(d[patKey]) : undefined,
        maternalId: d[matKey] ? String(d[matKey]) : undefined,
        spouseId: d.spouseId ? String(d.spouseId) : undefined,
        affected,
        carrier,
        deceased,
        proband,
        insideText: d.insideText ? String(d.insideText) : undefined,
        shading: d.shading ? String(d.shading) : undefined,
        color: d.color ? String(d.color) : undefined,
        color2: d.color2 ? String(d.color2) : undefined,
        colorQ1: d.colorQ1 ? String(d.colorQ1) : undefined,
        colorQ2: d.colorQ2 ? String(d.colorQ2) : undefined,
        colorQ3: d.colorQ3 ? String(d.colorQ3) : undefined,
        colorQ4: d.colorQ4 ? String(d.colorQ4) : undefined,
        stillbirth: Boolean(d.stillbirth),
        genotype: d[genoKey] ? String(d[genoKey]) : undefined,
        genotype2: d.genotype2 ? String(d.genotype2) : undefined,
        age: d[ageKey] !== undefined ? String(d[ageKey]) : "",
        dob: d.dob ? String(d.dob) : undefined,
        condition: d[condKey] ? String(d[condKey]) : undefined,
        generation: typeof d.generation === "number" && d.generation > 0 ? d.generation : undefined,
        x: typeof d.x === "number" && !isNaN(d.x) ? d.x : 0,
        y: typeof d.y === "number" && !isNaN(d.y) ? d.y : 0,
      };
    });

    const hasCoordinates = nodes.every((n) => n.x > 0 && n.y > 0);
    const rawEdges: PedigreeEdge[] = Array.isArray((data as any).edges) ? (data as any).edges : [];

    if (hasCoordinates && rawEdges.length > 0) {
      return {
        nodes,
        edges: rawEdges,
        annotations: (annotations as any) || [],
      };
    }

    // Run auto-layout algorithm to derive clean coordinates and lineage edges
    const layoutResult = computeAutoLayout(nodes, rawEdges);
    return {
      ...layoutResult,
      annotations: (annotations as any) || [],
    };
  }, [data, config, styles, annotations, storeCanvasData]);

  return (
    <div className="w-full h-full flex items-center justify-center overflow-visible">
      <PedigreeCanvas
        canvasData={canvasData}
        config={{
          nodeSize: styles?.symbolSize || 44,
          edgeWidthNormal: styles?.lineWidth || 1.75,
          nodeStrokeColor: styles?.colors?.[0] || "#111827",
          edgeColor: styles?.colors?.[0] || "#111827",
        }}
        styles={styles}
        title={config?.title || styles?.title}
        panelLetter={styles?.panelLetter}
        showLegend={styles?.showLegend !== false}
        width={width}
        height={height}
        journalPreset={journalPreset}
      />
    </div>
  );
}
