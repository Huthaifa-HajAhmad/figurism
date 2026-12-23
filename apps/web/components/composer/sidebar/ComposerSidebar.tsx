import type { Composer } from "../useComposer";
import { GridRatioSection } from "./GridRatioSection";
import { LayoutSection } from "./LayoutSection";
import { LegendSection } from "./LegendSection";
import { LetteringSection } from "./LetteringSection";
import { PaletteSection } from "./PaletteSection";
import { PanelListSection } from "./PanelListSection";
import { SpacingSection } from "./SpacingSection";

export function ComposerSidebar({ composer }: { composer: Composer }) {
  const { composition, change } = composer;

  return (
    <aside aria-label="Composer settings" className="w-80 flex-shrink-0 bg-white border-r border-gray-200 flex flex-col shadow-xs z-10 overflow-y-auto p-4 space-y-5">
      <LayoutSection composition={composition} onChange={change} />
      <GridRatioSection composition={composition} onChange={change} />
      <LetteringSection composition={composition} onChange={change} />
      <SpacingSection composition={composition} onChange={change} />
      <PaletteSection composition={composition} onChange={change} />
      <LegendSection composer={composer} />
      <PanelListSection composer={composer} />
    </aside>
  );
}
