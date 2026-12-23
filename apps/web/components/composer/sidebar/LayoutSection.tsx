import { LayoutGrid } from "lucide-react";
import type { MultiPanelLayoutGrid } from "@/lib/figures/types";
import type { CompositionControlProps } from "../composition";
import { SectionTitle } from "./SectionTitle";

const GRID_OPTIONS: { value: MultiPanelLayoutGrid; label: string; description: string }[] = [
  { value: "2x2", label: "2 × 2 Grid", description: "4 Quadrant Panels (A, B, C, D)" },
  { value: "1_top_2_bottom", label: "1 Top + 2 Bottom", description: "Hero Panel A on Top, B & C Bottom" },
  { value: "2_top_1_bottom", label: "2 Top + 1 Bottom", description: "Panels A & B Top, Hero C Bottom" },
  { value: "1x2", label: "1 × 2 Row", description: "2 Horizontal Panels (A, B)" },
  { value: "2x1", label: "2 × 1 Column", description: "2 Vertical Stacked Panels (A, B)" },
  { value: "1x3", label: "1 × 3 Strip", description: "3 Horizontal Strip Panels (A, B, C)" },
  { value: "3x1", label: "3 × 1 Stack", description: "3 Vertical Stacked Panels (A, B, C)" },
  { value: "2x3", label: "2 × 3 Matrix", description: "6 Panels (2 rows × 3 cols)" },
  { value: "3x2", label: "3 × 2 Matrix", description: "6 Panels (3 rows × 2 cols)" },
];

export function LayoutSection({ composition, onChange }: CompositionControlProps) {
  return (
    <section className="space-y-2.5">
      <div className="flex items-center justify-between">
        <SectionTitle icon={LayoutGrid}>Layout Template</SectionTitle>
        <span className="text-[10px] font-mono text-gray-500">9 Presets</span>
      </div>

      <div className="grid grid-cols-2 gap-1.5">
        {GRID_OPTIONS.map((opt) => (
          <button
            key={opt.value}
            aria-pressed={composition.layoutGrid === opt.value}
            onClick={() => onChange({ layoutGrid: opt.value })}
            className={`p-2 rounded-xl border text-left transition-all ${
              composition.layoutGrid === opt.value
                ? "border-[#0D7377] bg-[#0D7377]/5 ring-1 ring-[#0D7377]"
                : "border-gray-200 hover:border-gray-300 bg-white"
            }`}
          >
            <span className="text-xs font-bold text-gray-900 block">{opt.label}</span>
            <span className="text-[10px] text-gray-600 block leading-tight mt-0.5">
              {opt.description}
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}
