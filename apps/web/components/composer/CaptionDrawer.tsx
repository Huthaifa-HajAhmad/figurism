import { useEffect, useId, useState } from "react";
import { AlignLeft, Check, Copy, X } from "lucide-react";
import { toFileName } from "@/lib/export/svg-file";
import { captionToLatex, captionToMarkdown } from "@/lib/figures/caption";
import { slotLetter } from "./composition";
import { formatPanelLetter } from "./layout-math";
import type { Composer } from "./useComposer";

type CaptionFormat = "md" | "latex";

interface CaptionDrawerProps {
  composer: Composer;
  isOpen: boolean;
  onClose: () => void;
}

export function CaptionDrawer({ composer, isOpen, onClose }: CaptionDrawerProps) {
  const { composition, visiblePanels, change } = composer;
  const introductionId = useId();
  const [lastCopy, setLastCopy] = useState<{ format: CaptionFormat; isDone: boolean } | null>(null);

  // Every copy starts a new timer and stops the old one, so the mark always stays for two seconds.
  useEffect(() => {
    if (!lastCopy?.isDone) return;
    const timer = setTimeout(() => setLastCopy(null), 2000);
    return () => clearTimeout(timer);
  }, [lastCopy]);

  if (!isOpen) return null;

  const copyCaption = async (format: CaptionFormat) => {
    const { title, captionIntroduction, panelLetterFormat } = composition;
    const caption = { title, introduction: captionIntroduction, panels: visiblePanels, letterFormat: panelLetterFormat };
    const textToCopy = format === "latex" ? captionToLatex(caption, toFileName(title)) : captionToMarkdown(caption);

    // The browser refuses when the user did not allow it, or when the page has no secure connection.
    try {
      await navigator.clipboard.writeText(textToCopy);
      setLastCopy({ format, isDone: true });
    } catch {
      setLastCopy({ format, isDone: false });
    }
  };

  const isCopied = (format: CaptionFormat) => lastCopy?.format === format && lastCopy.isDone;

  return (
    <div className="bg-white border-t border-gray-200 shadow-xl p-4 max-h-72 overflow-y-auto flex-shrink-0 z-20">
      <div className="max-w-4xl mx-auto space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlignLeft className="w-4 h-4 text-[#0D7377]" />
            <h2 className="text-xs font-bold text-gray-900 uppercase tracking-wide">
              Publication Manuscript Caption Builder
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <CopyButton
              label="Markdown"
              title="Copy formatted markdown caption"
              isCopied={isCopied("md")}
              onClick={() => copyCaption("md")}
            />
            <CopyButton
              label="LaTeX"
              title="Copy LaTeX figure block"
              isCopied={isCopied("latex")}
              onClick={() => copyCaption("latex")}
            />
            <button
              onClick={onClose}
              aria-label="Close caption"
              className="p-1 text-gray-500 hover:text-gray-700 rounded"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {lastCopy && !lastCopy.isDone && (
          <p role="alert" className="p-2 text-xs bg-red-50 border border-red-200 text-red-800 rounded-lg">
            The caption could not be copied. Please allow this page to use the clipboard and try again.
          </p>
        )}

        <div>
          <label htmlFor={introductionId} className="text-[11px] font-semibold text-gray-600 block mb-1">
            Figure Overview & Context
          </label>
          <textarea
            id={introductionId}
            value={composition.captionIntroduction}
            onChange={(e) => change({ captionIntroduction: e.target.value })}
            rows={2}
            className="w-full text-xs p-2 border border-gray-200 rounded-lg focus:border-[#0D7377] resize-none"
            placeholder="Enter main figure overview description..."
          />
        </div>

        <PanelNotes composer={composer} />
      </div>
    </div>
  );
}

interface CopyButtonProps {
  label: string;
  title: string;
  isCopied: boolean;
  onClick: () => void;
}

function CopyButton({ label, title, isCopied, onClick }: CopyButtonProps) {
  return (
    <button
      onClick={onClick}
      className="px-2.5 py-1 text-xs font-medium text-gray-700 hover:text-gray-900 bg-gray-100 hover:bg-gray-200 rounded-md transition-colors flex items-center gap-1"
      title={title}
    >
      {isCopied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
      <span>{isCopied ? "Copied" : label}</span>
    </button>
  );
}

function PanelNotes({ composer: { composition, visiblePanels, setCaptionNote } }: { composer: Composer }) {
  return (
    <div className="space-y-2 pt-1">
      <span className="text-[11px] font-semibold text-gray-600 block">
        Sub-panel Notes
      </span>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
        {visiblePanels.map((p) => (
          <div key={p.id} className="flex items-start gap-2 bg-gray-50 p-2 rounded-lg border border-gray-100">
            <span className="font-bold text-xs font-serif text-[#0D7377] pt-1">
              {formatPanelLetter(p.letter || slotLetter(p.slotIndex), composition.panelLetterFormat)}
            </span>
            <input
              type="text"
              aria-label={`Note for panel ${p.letter || slotLetter(p.slotIndex)}`}
              value={p.captionNote || ""}
              onChange={(e) => setCaptionNote(p.id, e.target.value)}
              className="flex-1 text-xs bg-white border border-gray-200 rounded px-2 py-1 focus:border-[#0D7377]"
              placeholder={`Describe Panel ${p.letter}...`}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
