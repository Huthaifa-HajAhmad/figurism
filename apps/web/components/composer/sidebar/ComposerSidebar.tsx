import { ChoiceGroup } from "@/components/ui/ChoiceGroup";
import { LABEL_CLASS } from "@/components/ui/field";
import type { Paper } from "@/lib/papers/paper";
import { CaptionIntroduction } from "../CaptionIntroduction";
import type { Composer } from "../useComposer";
import { FigurePlace } from "./FigurePlace";
import { GridRatioSection } from "./GridRatioSection";
import { LayoutSection } from "./LayoutSection";
import { LegendSection } from "./LegendSection";
import { LetteringSection } from "./LetteringSection";
import { PaperColors } from "./PaperColors";
import { SpacingSection } from "./SpacingSection";

const WIDTHS = [
  { value: "one", label: "One column" },
  { value: "two", label: "Two columns" },
] as const;

interface ComposerSidebarProps {
  composer: Composer;
  onPaletteChange: (paletteId: Paper["paletteId"]) => void;
  onMove: (step: 1 | -1) => void;
  onRemove: () => void;
}

/** The settings of a figure on its page, and the colours of the whole paper. */
export function ComposerSidebar({ composer, onPaletteChange, onMove, onRemove }: ComposerSidebarProps) {
  const section = { composition: composer.composition, onChange: composer.change };
  return (
    <div className="space-y-6">
      <h2 className="text-h2 font-semibold">{composer.title}</h2>
      <CaptionIntroduction {...section} />
      <LayoutSection {...section} />
      <div>
        <span className={LABEL_CLASS}>Width on the page</span>
        <ChoiceGroup label="Width on the page" options={WIDTHS} value={composer.composition.columns} onChange={(columns) => composer.change({ columns })} />
      </div>
      <PaperColors paletteId={composer.paper.paletteId} onChange={onPaletteChange} />
      <LegendSection composer={composer} />
      <GridRatioSection {...section} />
      <SpacingSection {...section} />
      <LetteringSection {...section} />
      <FigurePlace composer={composer} onMove={onMove} onRemove={onRemove} />
    </div>
  );
}
