import { X } from "lucide-react";
import { slotLetter, type Composition } from "../composition";
import { formatPanelLetter } from "../layout-math";

interface PanelListSectionProps {
  composition: Composition;
  onRemovePanel: (slotIndex: number) => void;
}

export function PanelListSection({ composition, onRemovePanel }: PanelListSectionProps) {
  const { panels, panelLetterFormat } = composition;

  return (
    <section className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold text-gray-800 uppercase tracking-wide block">
          Active Panel Slots
        </span>
        <span className="text-[10px] text-gray-400 font-mono">
          {panels.length} Assigned
        </span>
      </div>
      <div className="space-y-1.5">
        {panels.map((p) => (
          <div
            key={p.id}
            className="flex items-center justify-between bg-white border border-gray-200 px-2.5 py-1.5 rounded-lg text-xs"
          >
            <div className="flex items-center gap-2 truncate">
              <span className="w-5 h-5 rounded bg-[#0D7377]/10 text-[#0D7377] font-serif font-bold text-xs flex items-center justify-center">
                {formatPanelLetter(p.letter || slotLetter(p.slotIndex), panelLetterFormat)}
              </span>
              <span className="font-medium text-gray-800 truncate">
                {p.title || p.templateId}
              </span>
            </div>
            <button
              onClick={() => onRemovePanel(p.slotIndex)}
              className="p-1 text-gray-400 hover:text-red-500 rounded hover:bg-red-50 transition-colors"
              title="Remove panel"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>
    </section>
  );
}
