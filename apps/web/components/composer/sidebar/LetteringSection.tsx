import { Type } from "lucide-react";
import { formatPoints } from "@/components/editor/fields/print-size";
import type { PanelLetterFormat } from "@/lib/figures/types";
import type { CompositionControlProps } from "../composition";
import { RangeField } from "./RangeField";
import { SectionTitle } from "./SectionTitle";

const LETTER_FORMATS: PanelLetterFormat[] = ["(A)", "A", "Fig. 1A", "a", "(a)", "A.", "Panel A", "[A]"];

const FONT_FAMILIES = [
  { value: "serif", label: "Serif" },
  { value: "sans", label: "Sans" },
] as const;

export function LetteringSection({ composition, onChange }: CompositionControlProps) {
  const { panelLetterFormat, panelLetterFontSize, panelLetterFontFamily } = composition;

  return (
    <section className="space-y-3 bg-gray-50/70 p-3.5 rounded-xl border border-gray-100">
      <div className="flex items-center justify-between">
        <SectionTitle icon={Type}>Panel Lettering</SectionTitle>
        <div className="flex items-center bg-gray-200/80 p-0.5 rounded-md text-[10px] font-semibold">
          {FONT_FAMILIES.map(({ value, label }) => (
            <button
              key={value}
              aria-pressed={panelLetterFontFamily === value}
              type="button"
              onClick={() => onChange({ panelLetterFontFamily: value })}
              className={`px-1.5 py-0.5 rounded transition-colors ${panelLetterFontFamily === value ? 'bg-white text-gray-900 shadow-2xs' : 'text-gray-600'}`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div>
        <span className="text-[11px] text-gray-600 block mb-1">Lettering Format</span>
        <div role="group" aria-label="Lettering Format" className="grid grid-cols-4 gap-1">
          {LETTER_FORMATS.map((format) => (
            <button
              key={format}
              aria-pressed={panelLetterFormat === format}
              type="button"
              onClick={() => onChange({ panelLetterFormat: format })}
              className={`py-1 text-xs font-semibold rounded border transition-colors ${
                panelLetterFormat === format
                  ? "bg-[#0D7377] text-white border-[#0D7377]"
                  : "bg-white text-gray-700 border-gray-200 hover:bg-gray-50"
              }`}
            >
              {format}
            </button>
          ))}
        </div>
      </div>

      <RangeField
        label="Font Size"
        display={formatPoints(panelLetterFontSize, composition.journalPreset)}
        min={10}
        max={28}
        value={panelLetterFontSize}
        onChange={(value) => onChange({ panelLetterFontSize: value })}
      />
    </section>
  );
}
