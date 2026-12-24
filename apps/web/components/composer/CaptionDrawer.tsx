import { useEffect, useId, useState } from "react";
import { Check, Copy, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { FIELD_CLASS, INPUT_CLASS, LABEL_CLASS } from "@/components/ui/field";
import { IconButton } from "@/components/ui/IconButton";
import { Notice } from "@/components/ui/Notice";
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
    <div className="bg-canvas border-t border-border p-4 max-h-72 overflow-y-auto flex-shrink-0 z-20">
      <div className="max-w-4xl mx-auto space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold">Publication Manuscript Caption Builder</h2>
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
            <IconButton label="Close caption" onClick={onClose}>
              <X className="w-4 h-4" />
            </IconButton>
          </div>
        </div>

        {lastCopy && !lastCopy.isDone && (
          <Notice tone="error" role="alert">
            The caption could not be copied. Please allow this page to use the clipboard and try again.
          </Notice>
        )}

        <div>
          <label htmlFor={introductionId} className={LABEL_CLASS}>
            Figure Overview & Context
          </label>
          <textarea
            id={introductionId}
            value={composition.captionIntroduction}
            onChange={(e) => change({ captionIntroduction: e.target.value })}
            rows={2}
            className={`${FIELD_CLASS} p-2 resize-none`}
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
    <Button onClick={onClick} title={title}>
      {isCopied ? <Check className="w-4 h-4 text-success" /> : <Copy className="w-4 h-4" />}
      {isCopied ? "Copied" : label}
    </Button>
  );
}

function PanelNotes({ composer: { composition, visiblePanels, setCaptionNote } }: { composer: Composer }) {
  return (
    <div className="pt-1">
      <span className={LABEL_CLASS}>Sub-panel Notes</span>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
        {visiblePanels.map((p) => (
          <div key={p.id} className="flex items-center gap-2">
            <span className="font-semibold text-xs">
              {formatPanelLetter(p.letter || slotLetter(p.slotIndex), composition.panelLetterFormat)}
            </span>
            <input
              type="text"
              aria-label={`Note for panel ${p.letter || slotLetter(p.slotIndex)}`}
              value={p.captionNote || ""}
              onChange={(e) => setCaptionNote(p.id, e.target.value)}
              className={INPUT_CLASS}
              placeholder={`Describe Panel ${p.letter}...`}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
