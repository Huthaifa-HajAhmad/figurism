import { useEffect, useState, type ReactNode } from "react";
import { X } from "lucide-react";
import { getSavedFigures } from "@/lib/figures/storage";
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
  const savedFigures = useSavedFigures();
  const [tab, setTab] = useState<"saved" | "templates">("saved");
  if (slotIndex === null) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
      <div className="bg-white rounded-2xl shadow-2xl border border-gray-200 w-full max-w-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between bg-gray-50/50">
          <div>
            <h3 className="text-base font-bold text-gray-900">
              Assign Slot {slotLetter(slotIndex)}
            </h3>
            <p className="text-xs text-gray-500">
              Select an existing saved figure from your workspace or pick a standard template.
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex border-b border-gray-200 px-6 gap-4 bg-white">
          <TabButton isActive={tab === "saved"} onClick={() => setTab("saved")}>
            Saved Figures ({savedFigures.length})
          </TabButton>
          <TabButton isActive={tab === "templates"} onClick={() => setTab("templates")}>
            Template Library ({COMPOSER_EXAMPLES.length})
          </TabButton>
        </div>

        <div className="p-6 max-h-96 overflow-y-auto space-y-3">
          {tab === "saved" ? (
            <SavedFigureList figures={savedFigures} onSelect={(figure) => onSelectFigure(slotIndex, figure)} />
          ) : (
            <ExampleList onSelect={(example) => onSelectExample(slotIndex, example)} />
          )}
        </div>
      </div>
    </div>
  );
}

function useSavedFigures() {
  const [savedFigures, setSavedFigures] = useState<SavedFigure[]>([]);

  useEffect(() => {
    async function loadFigures() {
      try {
        setSavedFigures(await getSavedFigures());
      } catch (err) {
        console.error("Failed to load figures for composer:", err);
      }
    }
    loadFigures();
  }, []);

  return savedFigures;
}

function TabButton({ isActive, onClick, children }: { isActive: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      onClick={onClick}
      className={`py-3 text-xs font-semibold border-b-2 transition-colors ${
        isActive
          ? "border-[#0D7377] text-[#0D7377]"
          : "border-transparent text-gray-500 hover:text-gray-800"
      }`}
    >
      {children}
    </button>
  );
}

function SavedFigureList({ figures, onSelect }: { figures: SavedFigure[]; onSelect: (figure: SavedFigure) => void }) {
  if (figures.length === 0) {
    return (
      <div className="text-center py-8 text-gray-400">
        <p className="text-xs">No saved figures found in your workspace.</p>
        <p className="text-[11px] text-gray-400 mt-1">
          Choose from the Template Library tab to get started immediately.
        </p>
      </div>
    );
  }

  return figures.map((figure) => (
    <ChoiceRow key={figure.id} title={figure.title} action="Select →" onClick={() => onSelect(figure)}>
      <div className="flex items-center gap-2 mt-1">
        <span className="text-[10px] font-semibold bg-gray-100 text-gray-600 px-2 py-0.5 rounded">
          {figure.templateId}
        </span>
        <span className="text-[10px] text-gray-400 font-mono">
          {new Date(figure.updatedAt).toLocaleDateString()}
        </span>
      </div>
    </ChoiceRow>
  ));
}

function ExampleList({ onSelect }: { onSelect: (example: ComposerExample) => void }) {
  return COMPOSER_EXAMPLES.map((example) => (
    <ChoiceRow key={example.templateId} title={example.title} action="Use Template →" onClick={() => onSelect(example)}>
      <span className="text-[10px] text-gray-500 block mt-0.5">
        Template: {example.templateId}
      </span>
    </ChoiceRow>
  ));
}

interface ChoiceRowProps {
  title: string;
  /** Text that appears on the right while the pointer is over the row. */
  action: string;
  onClick: () => void;
  children: ReactNode;
}

function ChoiceRow({ title, action, onClick, children }: ChoiceRowProps) {
  return (
    <div
      onClick={onClick}
      className="flex items-center justify-between p-3.5 border border-gray-200 hover:border-[#0D7377] rounded-xl hover:bg-[#0D7377]/5 transition-all cursor-pointer group"
    >
      <div>
        <span className="text-xs font-bold text-gray-900 group-hover:text-[#0D7377] transition-colors block">
          {title}
        </span>
        {children}
      </div>
      <span className="text-xs font-semibold text-[#0D7377] opacity-0 group-hover:opacity-100 transition-opacity">
        {action}
      </span>
    </div>
  );
}
