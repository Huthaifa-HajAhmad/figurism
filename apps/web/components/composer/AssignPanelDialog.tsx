import { useEffect, useState, type ReactNode } from "react";
import { ArrowRight, X } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Dialog } from "@/components/ui/Dialog";
import { IconButton } from "@/components/ui/IconButton";
import { Notice } from "@/components/ui/Notice";
import { TabList, TabPanel } from "@/components/ui/Tabs";
import { getSavedFigures, type FigureList } from "@/lib/figures/storage";
import type { SavedFigure } from "@/lib/figures/types";
import { COMPOSER_EXAMPLES } from "@/lib/sample-data/composer-examples";
import { slotLetter, type ComposerExample } from "./composition";

interface AssignPanelDialogProps {
  /** The slot that gets a new panel. The dialog is closed while this is null. */
  slotIndex: number | null;
  onSelectFigure: (slotIndex: number, figure: SavedFigure) => void;
  onSelectExample: (slotIndex: number, example: ComposerExample) => void;
  onClose: () => void;
}

/** Stays mounted while it is closed, so it remembers the last tab and loads the saved figures only once. */
export function AssignPanelDialog({ slotIndex, onSelectFigure, onSelectExample, onClose }: AssignPanelDialogProps) {
  const saved = useSavedFigures();
  const [tab, setTab] = useState<"saved" | "templates">("saved");
  if (slotIndex === null) return null;

  return (
    <Dialog
      label={`Assign Slot ${slotLetter(slotIndex)}`}
      onClose={onClose}
      className="max-w-xl"
    >
      <div className="px-6 pt-5 pb-2 flex items-start justify-between">
        <div>
          <h2 className="text-h2 font-semibold">Assign Slot {slotLetter(slotIndex)}</h2>
          <p className="text-sm text-text-secondary">
            Select an existing saved figure from your workspace or pick a standard template.
          </p>
        </div>
        <IconButton label="Close" onClick={onClose}>
          <X className="w-5 h-5" />
        </IconButton>
      </div>

      <TabList
        name="assign"
        label="Source of the panel"
        tabs={[
          { id: "saved", content: `Saved Figures (${saved?.figures.length ?? "…"})` },
          { id: "templates", content: `Template Library (${COMPOSER_EXAMPLES.length})` },
        ]}
        active={tab}
        onChange={setTab}
        className="px-6 gap-5"
        tabClassName="py-2.5 text-sm"
      />

      <TabPanel name="assign" active={tab} className="p-6 max-h-96 overflow-y-auto space-y-2">
        {tab === "saved" ? (
          <SavedFigureList saved={saved} onSelect={(figure) => onSelectFigure(slotIndex, figure)} />
        ) : (
          <ExampleList onSelect={(example) => onSelectExample(slotIndex, example)} />
        )}
      </TabPanel>
    </Dialog>
  );
}

/** Null until the list is loaded. */
function useSavedFigures() {
  const [saved, setSaved] = useState<FigureList | null>(null);

  useEffect(() => {
    getSavedFigures().then(setSaved);
  }, []);

  return saved;
}

interface SavedFigureListProps {
  saved: FigureList | null;
  onSelect: (figure: SavedFigure) => void;
}

function SavedFigureList({ saved, onSelect }: SavedFigureListProps) {
  if (!saved) return <p className="text-center py-8 text-xs text-text-secondary">Loading saved figures…</p>;
  return (
    <>
      {!saved.isComplete && (
        <Notice tone="warning" role="status">
          The figures on the server could not be loaded. This list shows only the figures saved in this browser.
        </Notice>
      )}
      <FigureRows figures={saved.figures} isComplete={saved.isComplete} onSelect={onSelect} />
    </>
  );
}

interface FigureRowsProps extends FigureList {
  onSelect: (figure: SavedFigure) => void;
}

function FigureRows({ figures, isComplete, onSelect }: FigureRowsProps) {
  if (figures.length === 0) {
    if (!isComplete) return null;
    return (
      <div className="text-center py-8 text-text-secondary">
        <p className="text-xs">No saved figures found in your workspace.</p>
        <p className="text-caption text-text-secondary mt-1">
          Choose from the Template Library tab to get started immediately.
        </p>
      </div>
    );
  }

  return figures.map((figure) => (
    <ChoiceRow key={figure.id} title={figure.title} action="Select" onClick={() => onSelect(figure)}>
      <span className="flex items-center gap-2 mt-1">
        <Badge>{figure.templateId}</Badge>
        <span className="text-caption text-text-secondary">
          {new Date(figure.updatedAt).toLocaleDateString()}
        </span>
      </span>
    </ChoiceRow>
  ));
}

function ExampleList({ onSelect }: { onSelect: (example: ComposerExample) => void }) {
  return COMPOSER_EXAMPLES.map((example) => (
    <ChoiceRow key={example.templateId} title={example.title} action="Use Template" onClick={() => onSelect(example)}>
      <span className="text-caption text-text-secondary block mt-0.5">
        Template: {example.templateId}
      </span>
    </ChoiceRow>
  ));
}

interface ChoiceRowProps {
  title: string;
  /** Text that appears on the right while the pointer is over the row, or while the keyboard is on it. */
  action: string;
  onClick: () => void;
  children: ReactNode;
}

function ChoiceRow({ title, action, onClick, children }: ChoiceRowProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full text-left flex items-center justify-between p-3 border border-border bg-surface-elevated hover:border-accent rounded-md hover:bg-accent-subtle transition-colors group"
    >
      <span>
        <span className="text-sm font-semibold block">
          {title}
        </span>
        {children}
      </span>
      <span className="flex items-center gap-1 text-xs font-semibold text-accent opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity">
        {action} <ArrowRight className="w-4 h-4" />
      </span>
    </button>
  );
}
