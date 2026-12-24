import { X } from "lucide-react";
import { Panel, PanelHeader } from "@/components/editor/fields/Panel";
import { Badge } from "@/components/ui/Badge";
import { IconButton } from "@/components/ui/IconButton";
import { slotLetter } from "../composition";
import { formatPanelLetter } from "../layout-math";
import type { Composer } from "../useComposer";

export function PanelListSection({ composer }: { composer: Composer }) {
  const { composition, visiblePanels, removePanel } = composer;
  const hiddenCount = composition.panels.length - visiblePanels.length;

  return (
    <Panel>
      <PanelHeader title="Active Panel Slots">{visiblePanels.length} Assigned</PanelHeader>
      <div className="divide-y divide-border">
        {visiblePanels.map((p) => (
          <div
            key={p.id}
            className="flex items-center justify-between gap-2 py-1.5 text-xs"
          >
            <div className="flex items-center gap-2 min-w-0">
              <Badge tone="accent">{formatPanelLetter(p.letter || slotLetter(p.slotIndex), composition.panelLetterFormat)}</Badge>
              <span className="font-medium truncate">
                {p.title || p.templateId}
              </span>
            </div>
            <IconButton label="Remove panel" isDanger onClick={() => removePanel(p.slotIndex)}>
              <X className="w-4 h-4" />
            </IconButton>
          </div>
        ))}
      </div>
      {hiddenCount > 0 && (
        <p className="text-caption text-text-secondary">
          {hiddenCount} more {hiddenCount === 1 ? "panel is" : "panels are"} hidden, because this layout has fewer slots.
        </p>
      )}
    </Panel>
  );
}
