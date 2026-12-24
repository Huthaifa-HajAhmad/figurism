import { useMemo } from "react";
import { ChartRenderer } from "@/components/charts/ChartRenderer";
import { withPaperColors } from "@/lib/color/paper-colors";
import type { PanelContent } from "./composition";

interface PanelChartProps {
  panel: PanelContent;
  paletteId: string | null;
  /** The colours of a shared legend. */
  groupColors?: Record<string, string>;
  /** The journal decides how large the texts are. */
  journalPreset: string;
  width: number;
  height: number;
}

/** The chart of a panel. It draws itself again only when something changed that it shows. */
export function PanelChart({ panel, paletteId, groupColors, journalPreset, width, height }: PanelChartProps) {
  const { templateId, title, data, canvasData, isCut, columnMappings, styles, annotations } = panel;
  return useMemo(() => (
    <ChartRenderer
      templateId={templateId}
      data={data}
      config={{ title: title ?? "", mappings: columnMappings, canvasData, isCut, showGrid: styles.showGrid !== false }}
      styles={{
        ...withPaperColors(templateId, styles, paletteId),
        ...(groupColors && { groupColors }),
        // The page writes the letter itself, so the chart must not write it again.
        panelLetter: "",
      }}
      annotations={annotations}
      journalPreset={journalPreset}
      width={width}
      height={height}
    />
  ), [templateId, title, data, canvasData, isCut, columnMappings, styles, annotations, paletteId, groupColors, journalPreset, width, height]);
}
