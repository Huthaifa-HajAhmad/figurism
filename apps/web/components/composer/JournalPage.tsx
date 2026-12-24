import React from "react";
import { BODY_FONT } from "@/lib/charts/fonts";
import { captionParts } from "@/lib/figures/caption";
import { journalName } from "@/lib/papers/paper";
import type { Composer } from "./useComposer";

interface JournalPageProps {
  composer: Composer;
  onCaptionPress: () => void;
  /** The figure in its printed size. */
  children: React.ReactNode;
}

/** Grey lines in place of the text of the paper. */
function TextLines({ count, className }: { count: number; className: string }) {
  return (
    <div role="img" aria-label="Place of the text of the paper" className={className}>
      {Array.from({ length: count }, (_, i) => (
        <i key={i} className="mb-[2mm] block h-[1.4mm] break-inside-avoid rounded-[2px] bg-surface" style={{ width: `${i % 10 === 9 ? 55 : 100 - ((i * 7) % 5)}%` }} />
      ))}
    </div>
  );
}

function PageCaption({ composer: { title, composition, visiblePanels }, onPress }: { composer: Composer; onPress: () => void }) {
  const parts = captionParts({
    title, introduction: composition.captionIntroduction, panels: visiblePanels, letterFormat: composition.panelLetterFormat,
  });
  return (
    <button
      type="button"
      title="Edit the caption"
      onClick={onPress}
      style={{ fontFamily: BODY_FONT }}
      className="mb-[5mm] mt-[3mm] block w-full rounded-[2px] text-left text-[2.85mm] leading-[1.42] hover:bg-accent-subtle"
    >
      <b>{parts.title}</b> {parts.introduction} {parts.notes.map(({ letter, text }) => <span key={letter}><b>{letter}</b> {text} </span>)}
    </button>
  );
}

/** The width of a page (210 mm), and the usual space beside the text (13.5 mm), in pixels. A very wide figure gets less. */
const PAGE_WIDTH = 794;
const SIDE_MARGIN = 51;

/** The figure on a page of the journal, in its real proportions. */
export function JournalPage({ composer, onCaptionPress, children }: JournalPageProps) {
  // A figure of one column leaves space for text beside it.
  const isNarrow = composer.composition.columns === "one";
  return (
    <article aria-label="Page of the journal" style={{ paddingInline: Math.min(SIDE_MARGIN, (PAGE_WIDTH - composer.canvasWidth) / 2) }} className="w-[210mm] pb-[12mm] pt-[9mm]">
      <p className="mb-[4mm] flex justify-between border-b border-border pb-[2.4mm] text-[3mm] text-text-secondary">
        <span>Article</span>
        <span>{journalName(composer.paper.journal)}</span>
      </p>
      <div className={isNarrow ? "grid gap-[5mm]" : ""} style={isNarrow ? { gridTemplateColumns: `${composer.canvasWidth}px minmax(0, 1fr)` } : undefined}>
        <div style={{ width: composer.canvasWidth }}>
          {children}
          <PageCaption composer={composer} onPress={onCaptionPress} />
        </div>
        <TextLines count={isNarrow ? 56 : 44} className={isNarrow ? "" : "columns-2 gap-[5mm]"} />
      </div>
    </article>
  );
}
