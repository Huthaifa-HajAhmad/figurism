"use client";

import React, { useMemo } from "react";
import { ChartProps } from "./BarChart";
import { PedigreeCanvas } from "../pedigree/PedigreeCanvas";
import { computeAutoLayout } from "../pedigree/auto-layout";
import { readAffectedColumn, readSex, readYesNo } from "../pedigree/clinical-values";
import type { CanvasData, PedigreeNode, PedigreeEdge } from "../pedigree/types";

/** A person without an id in the table gets one from the number of the row. */
const readId = (row: Record<string, any>, index: number, idKey: string) => String(row[idKey] || row.id || `Indiv-${index + 1}`);

export function PedigreeTree({
  data,
  config,
  styles,
  annotations,
  journalPreset,
  width,
  height,
}: ChartProps) {
  // A .ppro file brings its own positions and relations. Without them, the layout is computed from the table.
  const canvasData: CanvasData = useMemo(() => {
    const explicitCanvas = config?.canvasData;
    if (explicitCanvas && Array.isArray(explicitCanvas.nodes) && explicitCanvas.nodes.length > 0) {
      // A different number of people means that the positions do not belong to this table.
      if (!data || data.length === 0 || explicitCanvas.nodes.length === data.length) {
        return {
          nodes: explicitCanvas.nodes,
          edges: explicitCanvas.edges || [],
          annotations: explicitCanvas.annotations || (annotations as any) || [],
          settings: explicitCanvas.settings || {},
        };
      }
    }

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

    const affected = readAffectedColumn(data.map((d) => d[affKey] ?? d.phenotype));

    const nodes: PedigreeNode[] = data.map((d: any, idx: number) => {
      const rawId = readId(d, idx, idKey);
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
        type: readSex(d[sexKey] || d.type || d.gender),
        paternalId: d[patKey] ? String(d[patKey]) : undefined,
        maternalId: d[matKey] ? String(d[matKey]) : undefined,
        spouseId: d.spouseId ? String(d.spouseId) : undefined,
        affected: affected[idx],
        carrier: readYesNo(d[carKey] ?? d.carrier),
        deceased: readYesNo(d[decKey] ?? d.deceased),
        proband: readYesNo(d[probKey] ?? d.proband ?? d.index),
        insideText: d.insideText ? String(d.insideText) : undefined,
        shading: d.shading ? String(d.shading) : undefined,
        color: d.color ? String(d.color) : undefined,
        color2: d.color2 ? String(d.color2) : undefined,
        colorQ1: d.colorQ1 ? String(d.colorQ1) : undefined,
        colorQ2: d.colorQ2 ? String(d.colorQ2) : undefined,
        colorQ3: d.colorQ3 ? String(d.colorQ3) : undefined,
        colorQ4: d.colorQ4 ? String(d.colorQ4) : undefined,
        stillbirth: readYesNo(d.stillbirth),
        genotype: d[genoKey] ? String(d[genoKey]) : undefined,
        genotype2: d.genotype2 ? String(d.genotype2) : undefined,
        age: String(d[ageKey] ?? ""),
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
  }, [data, config, annotations]);

  const shownData = useMemo(() => {
    const idKey = config?.mappings?.individualId || "individualId";
    const rowOf = new Map((data ?? []).map((row, index) => [readId(row, index, idKey), row]));
    // The people lose these texts before the layout, so that no empty space stays below them.
    const hidden = styles?.showPhenotypes === false && { age: "", dob: undefined, condition: undefined };
    return { ...canvasData, nodes: canvasData.nodes.map((node) => ({ ...node, ...hidden, row: rowOf.get(node.id) })) };
  }, [canvasData, data, config, styles?.showPhenotypes]);

  return (
    <div className="w-full h-full flex items-center justify-center overflow-visible">
      <PedigreeCanvas
        canvasData={shownData}
        config={{
          edgeWidthNormal: styles?.lineWidth || 1.75,
          nodeStrokeColor: styles?.colors?.[0] || "#111827",
          edgeColor: styles?.colors?.[0] || "#111827",
          ...(styles?.showGenotypes !== undefined && { showGenotypes: styles.showGenotypes }),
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
