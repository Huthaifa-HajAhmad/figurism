import { X } from "lucide-react";
import { slotLetter } from "../composition";
import { formatPanelLetter } from "../layout-math";
import type { Composer } from "../useComposer";

export function PanelListSection({ composer }: { composer: Composer }) {
  const { composition, visiblePanels, removePanel } = composer;
  const hiddenCount = composition.panels.length - visiblePanels.length;

  return (
    <section className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold text-gray-800 uppercase tracking-wide block">
          Active Panel Slots
        </span>
        <span className="text-[10px] text-gray-400 font-mono">
          {visiblePanels.length} Assigned
        </span>
      </div>
      <div className="space-y-1.5">
        {visiblePanels.map((p) => (
          <div
            key={p.id}
            className="flex items-center justify-between bg-white border border-gray-200 px-2.5 py-1.5 rounded-lg text-xs"
          >
            <div className="flex items-center gap-2 truncate">
              <span className="w-5 h-5 rounded bg-[#0D7377]/10 text-[#0D7377] font-serif font-bold text-xs flex items-center justify-center">
                {formatPanelLetter(p.letter || slotLetter(p.slotIndex), composition.panelLetterFormat)}
              </span>
              <span className="font-medium text-gray-800 truncate">
                {p.title || p.templateId}
              </span>
            </div>
            <button
              onClick={() => removePanel(p.slotIndex)}
              className="p-1 text-gray-400 hover:text-red-500 rounded hover:bg-red-50 transition-colors"
              title="Remove panel"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>
      {hiddenCount > 0 && (
        <p className="text-[11px] text-gray-500">
          {hiddenCount} more {hiddenCount === 1 ? "panel is" : "panels are"} hidden, because this layout has fewer slots.
        </p>
      )}
    </section>
  );
}
