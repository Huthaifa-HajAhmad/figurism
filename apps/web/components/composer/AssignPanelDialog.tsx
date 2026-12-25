import { useState, type ReactNode } from "react";
import { ArrowRight, X } from "lucide-react";
import { Dialog } from "@/components/ui/Dialog";
import { IconButton } from "@/components/ui/IconButton";
import { Notice } from "@/components/ui/Notice";
import { TabList, TabPanel } from "@/components/ui/Tabs";
import type { ChartRecord } from "@/lib/figures/types";
import type { PanelRef } from "@/lib/papers/paper";
import { COMPOSER_EXAMPLES } from "@/lib/sample-data/composer-examples";
import { TemplateRegistry } from "@/lib/templates/registry";
import { slotLetter } from "./composition";

interface AssignPanelDialogProps {
  /** The slot that gets a new panel. The dialog is closed while this is null. */
  slotIndex: number | null;
  charts: ChartRecord[];
  /** False when the charts on the server could not be loaded. */
  isComplete: boolean;
  onChoose: (slotIndex: number, source: Pick<PanelRef, "chartId" | "exampleId">) => void;
  onClose: () => void;
}

/** Stays mounted while it is closed, so it remembers the last tab. */
export function AssignPanelDialog({ slotIndex, charts, isComplete, onChoose, onClose }: AssignPanelDialogProps) {
  const [tab, setTab] = useState<"saved" | "examples">("saved");
  if (slotIndex === null) return null;
  const title = `Choose panel ${slotLetter(slotIndex)}`;

  return (
    <Dialog label={title} onClose={onClose} className="max-w-xl">
      <div className="flex items-start justify-between px-6 pb-2 pt-5">
        <div>
          <h2 className="text-h2 font-semibold">{title}</h2>
          <p className="text-sm text-text-secondary">Take one of your charts, or plan the figure with an example.</p>
        </div>
        <IconButton label="Close" onClick={onClose}><X className="h-5 w-5" /></IconButton>
      </div>

      <TabList
        name="assign"
        label="Source of the panel"
        tabs={[
          { id: "saved", content: `Your charts (${charts.length})` },
          { id: "examples", content: `Examples (${COMPOSER_EXAMPLES.length})` },
        ]}
        active={tab}
        onChange={setTab}
        className="gap-5 px-6"
        tabClassName="py-2.5 text-sm"
      />

      <TabPanel name="assign" active={tab} className="max-h-96 space-y-2 overflow-y-auto p-6">
        {tab === "saved"
          ? <ChartList charts={charts} isComplete={isComplete} onSelect={(chartId) => onChoose(slotIndex, { chartId })} />
          : COMPOSER_EXAMPLES.map(({ templateId, title: name }) => (
              <ChoiceRow key={templateId} title={name} onClick={() => onChoose(slotIndex, { exampleId: templateId })} />
            ))}
      </TabPanel>
    </Dialog>
  );
}

interface ChartListProps extends Pick<AssignPanelDialogProps, "charts" | "isComplete"> {
  onSelect: (chartId: string) => void;
}

function ChartList({ charts, isComplete, onSelect }: ChartListProps) {
  return (
    <>
      {!isComplete && (
        <Notice tone="warning" role="status">
          The charts on the server could not be loaded. This list shows only the charts saved in this browser.
        </Notice>
      )}
      {isComplete && charts.length === 0 && (
        <p className="py-8 text-center text-sm text-text-secondary">You have no saved charts yet. An example can hold the place until then.</p>
      )}
      {charts.map(({ id, title, templateId, updatedAt }) => (
        <ChoiceRow key={id} title={title} onClick={() => onSelect(id)}>
          {TemplateRegistry.getById(templateId)?.name ?? templateId}, changed on {new Date(updatedAt).toLocaleDateString()}
        </ChoiceRow>
      ))}
    </>
  );
}

function ChoiceRow({ title, onClick, children }: { title: string; onClick: () => void; children?: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group flex w-full items-center justify-between rounded-md border border-border bg-surface-elevated p-3 text-left transition-colors hover:border-accent hover:bg-accent-subtle"
    >
      <span>
        <span className="block text-sm font-semibold">{title}</span>
        {children && <span className="mt-0.5 block text-xs text-text-secondary">{children}</span>}
      </span>
      <ArrowRight className="h-4 w-4 text-accent opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100" />
    </button>
  );
}
