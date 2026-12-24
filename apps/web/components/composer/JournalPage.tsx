import React from "react";
import { BODY_FONT } from "@/lib/charts/fonts";
import { pxToMm } from "@/lib/charts/resolve-dimensions";
import { captionParts } from "@/lib/figures/caption";
import { JOURNAL_PRESETS } from "./journal-presets";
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

function PageCaption({ composer: { composition, visiblePanels }, onPress }: { composer: Composer; onPress: () => void }) {
  const { title, introduction, notes } = captionParts({
    title: composition.title, introduction: composition.captionIntroduction, panels: visiblePanels, letterFormat: composition.panelLetterFormat,
  });
  return (
    <button
      type="button"
      title="Edit the caption"
      onClick={onPress}
      style={{ fontFamily: BODY_FONT }}
      className="mb-[5mm] mt-[3mm] block w-full rounded-[2px] text-left text-[2.85mm] leading-[1.42] hover:bg-accent-subtle"
    >
      <b>{title}</b> {introduction} {notes.map(({ letter, text }) => <span key={letter}><b>{letter}</b> {text} </span>)}
    </button>
  );
}

/** A figure of one column leaves space for text beside it. In millimetres. */
const ONE_COLUMN = 100;

/** The figure on a page of the journal, in its real proportions. */
export function JournalPage({ composer, onCaptionPress, children }: JournalPageProps) {
  const isNarrow = pxToMm(composer.canvasWidth) < ONE_COLUMN;
  const journal = JOURNAL_PRESETS.find(({ value }) => value === composer.composition.journalPreset)!.label.replace(/ \(.*/, "");
  return (
    <article aria-label="Page of the journal" className="w-[210mm] px-[13.5mm] pb-[12mm] pt-[9mm]">
      <p className="mb-[4mm] flex justify-between border-b border-border pb-[2.4mm] text-[3mm] text-text-secondary">
        <span>Article</span>
        <span>{journal}</span>
      </p>
      <div className={isNarrow ? "grid grid-cols-2 gap-[5mm]" : ""}>
        <div style={{ width: composer.canvasWidth }}>
          {children}
          <PageCaption composer={composer} onPress={onCaptionPress} />
        </div>
        <TextLines count={isNarrow ? 56 : 44} className={isNarrow ? "" : "columns-2 gap-[5mm]"} />
      </div>
    </article>
  );
}
