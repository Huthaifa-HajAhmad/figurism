import type { PaperPage } from "@/components/papers/usePaperPage";
import { PAGES, type Destination } from "@/components/workspace/goto-search";
import type { Workspace } from "@/components/workspace/useWorkspace";
import { JOURNALS } from "@/lib/papers/paper";
import type { Composer } from "./useComposer";

interface PageActions {
  toggleCaption: () => void;
  /** Opens the window that puts a chart into a slot. */
  assign: (slotIndex: number) => void;
  open: (address: string) => void;
}

/** Everything that "Go to" can find from a figure on its page. */
export function composerDestinations(
  { slots, visiblePanels }: Composer,
  { editor: { paper, change }, openFigure }: PaperPage,
  { toggle, toggleFocus }: Workspace,
  { toggleCaption, assign, open }: PageActions
): Destination[] {
  return [
    ...paper!.figures.map(({ id }, index) => ({ name: `Figure ${index + 1}`, detail: "This paper", go: () => openFigure(id) })),
    ...slots.map(({ slotIndex, defaultLetter }) => ({
      name: `Panel ${defaultLetter}: ${visiblePanels.find((panel) => panel.slotIndex === slotIndex)?.title ?? "empty"}`,
      detail: "Choose a chart",
      go: () => assign(slotIndex),
    })),
    { name: "Caption", detail: "Tool", go: toggleCaption },
    { name: "Fixes", detail: "Tool", go: () => toggle("fixes") },
    { name: "Settings", detail: "Tool", go: () => toggle("settings") },
    { name: "Focus", detail: "Tool", go: toggleFocus },
    ...JOURNALS.map(({ value, label }) => ({ name: label, detail: "Journal", go: () => change(() => ({ journal: value })) })),
    ...PAGES.map(({ name, address }) => ({ name, detail: "Page", go: () => open(address) })),
  ];
}
