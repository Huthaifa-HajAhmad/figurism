import { Sliders } from "lucide-react";
import type { MultiPanelLayoutGrid } from "@/lib/figures/types";
import type { CompositionControlProps } from "../composition";
import { RangeField } from "./RangeField";
import { SectionTitle } from "./SectionTitle";

const GRIDS_WITH_ROW_SPLIT: MultiPanelLayoutGrid[] = ["1_top_2_bottom", "2_top_1_bottom", "2x1", "2x2"];
const GRIDS_WITH_COLUMN_SPLIT: MultiPanelLayoutGrid[] = ["1x2", "2x2"];

const formatRatio = (ratio: number) => `${Math.round(ratio * 100)} / ${Math.round((1 - ratio) * 100)}%`;

export function GridRatioSection({ composition, onChange }: CompositionControlProps) {
  const { layoutGrid, splitRatioRow, splitRatioCol } = composition;
  const hasRowSplit = GRIDS_WITH_ROW_SPLIT.includes(layoutGrid);
  const hasColumnSplit = GRIDS_WITH_COLUMN_SPLIT.includes(layoutGrid);
  if (!hasRowSplit && !hasColumnSplit) return null;

  return (
    <section className="space-y-2.5 bg-gray-50/70 p-3 rounded-xl border border-gray-100">
      <div className="flex items-center justify-between">
        <SectionTitle icon={Sliders}>Grid Split Ratios</SectionTitle>
        <button
          onClick={() => onChange({ splitRatioRow: 0.5, splitRatioCol: 0.5 })}
          className="text-[10px] text-[#0D7377] hover:underline"
        >
          Reset 50/50
        </button>
      </div>

      {hasRowSplit && (
        <RangeField
          label="Row Split (Top / Bottom)"
          display={formatRatio(splitRatioRow)}
          min={0.3}
          max={0.7}
          step={0.05}
          value={splitRatioRow}
          onChange={(value) => onChange({ splitRatioRow: value })}
        />
      )}

      {hasColumnSplit && (
        <RangeField
          label="Column Split (Left / Right)"
          display={formatRatio(splitRatioCol)}
          min={0.3}
          max={0.7}
          step={0.05}
          value={splitRatioCol}
          onChange={(value) => onChange({ splitRatioCol: value })}
        />
      )}
    </section>
  );
}
