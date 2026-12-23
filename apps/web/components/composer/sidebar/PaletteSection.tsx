import { Palette } from "lucide-react";
import { PalettePicker } from "@/components/editor/PalettePicker";
import type { CompositionControlProps } from "../composition";

export function PaletteSection({ composition, onChange }: CompositionControlProps) {
  return (
    <section className="space-y-3 bg-gray-50/70 p-3.5 rounded-xl border border-gray-100">
      <label className="flex items-center justify-between text-xs font-bold text-gray-800 uppercase tracking-wide cursor-pointer">
        <span className="flex items-center gap-1.5">
          <Palette className="w-3.5 h-3.5 text-[#0D7377]" />
          <span>Harmonize Palettes</span>
        </span>
        <input
          type="checkbox"
          checked={composition.harmonizePalette}
          onChange={(e) => onChange({ harmonizePalette: e.target.checked })}
          className="rounded border-gray-300 text-[#0D7377] focus:ring-[#0D7377] w-4 h-4 cursor-pointer"
        />
      </label>

      {composition.harmonizePalette && (
        <div className="space-y-2 pt-2 border-t border-gray-200/60">
          <span className="text-[11px] text-gray-600 block">
            Select color palette applied to all sub-panels:
          </span>
          <PalettePicker
            selectedId={composition.sharedPaletteId}
            onSelect={(id) => onChange({ sharedPaletteId: id })}
          />
        </div>
      )}
    </section>
  );
}
