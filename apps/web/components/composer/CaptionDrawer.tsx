import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { Check, Copy, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { INPUT_CLASS, LABEL_CLASS } from "@/components/ui/field";
import { IconButton } from "@/components/ui/IconButton";
import { Notice } from "@/components/ui/Notice";
import { toFileName } from "@/lib/export/svg-file";
import { captionToLatex, captionToMarkdown } from "@/lib/figures/caption";
import { CaptionIntroduction } from "./CaptionIntroduction";
import { formatPanelLetter } from "@/lib/papers/layout-math";
import type { Composer } from "./useComposer";

type CaptionFormat = "md" | "latex";

/** Copies the caption, and remembers for two seconds that it worked. */
function useCaptionCopy({ title, composition, visiblePanels }: Composer) {
  const [lastCopy, setLastCopy] = useState<{ format: CaptionFormat; isDone: boolean } | null>(null);

  // Every copy starts a new timer and stops the old one, so the mark always stays for two seconds.
  useEffect(() => {
    if (!lastCopy?.isDone) return;
    const timer = setTimeout(() => setLastCopy(null), 2000);
    return () => clearTimeout(timer);
  }, [lastCopy]);

  const copy = async (format: CaptionFormat) => {
    const caption = { title, introduction: composition.captionIntroduction, panels: visiblePanels, letterFormat: composition.panelLetterFormat };
    const text = format === "latex" ? captionToLatex(caption, toFileName(title)) : captionToMarkdown(caption);
    // The browser refuses when the user did not allow it, or when the page has no secure connection.
    try {
      await navigator.clipboard.writeText(text);
      setLastCopy({ format, isDone: true });
    } catch {
      setLastCopy({ format, isDone: false });
    }
  };

  return {
    copy,
    isCopied: (format: CaptionFormat) => lastCopy?.format === format && lastCopy.isDone,
    hasFailed: lastCopy?.isDone === false,
  };
}

/** Moves the keyboard into the drawer when it opens, and back again when it closes. */
function useKeyboardFocus(isOpen: boolean) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const drawer = ref.current;
    if (!isOpen || !drawer) return;
    const before = document.activeElement;
    drawer.focus({ preventScroll: true });
    // React has already removed the drawer when this runs, and the keyboard is then on nothing.
    return () => {
      if (document.activeElement === document.body && before instanceof HTMLElement) before.focus({ preventScroll: true });
    };
  }, [isOpen]);
  return ref;
}

interface CaptionDrawerProps {
  composer: Composer;
  isOpen: boolean;
  onClose: () => void;
}

export function CaptionDrawer({ composer, isOpen, onClose }: CaptionDrawerProps) {
  const { copy, isCopied, hasFailed } = useCaptionCopy(composer);
  const ref = useKeyboardFocus(isOpen);
  if (!isOpen) return null;
  // The keys of the page do not work inside a text field, but Escape should close the caption from there too.
  const closeWithEscape = (event: KeyboardEvent) => {
    if (event.key !== "Escape") return;
    event.stopPropagation();
    onClose();
  };

  return (
    <section
      ref={ref}
      aria-label={`Caption of ${composer.title}`}
      tabIndex={-1}
      onKeyDown={closeWithEscape}
      className="max-h-72 w-full max-w-4xl space-y-3 overflow-y-auto rounded-[13px] bg-surface-elevated p-4 shadow-float"
    >
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold">Caption of {composer.title}</h2>
        <div className="flex items-center gap-2">
          <CopyButton label="Markdown" title="Copy the caption as Markdown" isCopied={isCopied("md")} onClick={() => copy("md")} />
          <CopyButton label="LaTeX" title="Copy the caption as LaTeX" isCopied={isCopied("latex")} onClick={() => copy("latex")} />
          <IconButton label="Close caption" onClick={onClose}><X className="h-4 w-4" /></IconButton>
        </div>
      </div>

      {hasFailed && (
        <Notice tone="error" role="alert">
          The caption could not be copied. Please allow this page to use the clipboard and try again.
        </Notice>
      )}

      <CaptionIntroduction composition={composer.composition} onChange={composer.change} />
      <PanelNotes composer={composer} />
    </section>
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
      {isCopied ? <Check className="h-4 w-4 text-success" /> : <Copy className="h-4 w-4" />}
      {isCopied ? "Copied" : label}
    </Button>
  );
}

function PanelNotes({ composer: { composition, visiblePanels, setCaptionNote } }: { composer: Composer }) {
  if (visiblePanels.length === 0) return null;
  return (
    <div>
      <span className={LABEL_CLASS}>About each panel</span>
      <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
        {visiblePanels.map(({ id, letter, title, captionNote }) => (
          <div key={id} className="flex items-center gap-2">
            <span className="text-xs font-semibold">{formatPanelLetter(letter, composition.panelLetterFormat)}</span>
            <input
              type="text"
              aria-label={`Note for panel ${letter}`}
              value={captionNote ?? ""}
              onChange={(event) => setCaptionNote(id, event.target.value)}
              className={INPUT_CLASS}
              placeholder={title}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
