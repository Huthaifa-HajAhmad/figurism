import { PAGES, type Destination } from "@/components/workspace/goto-search";
import type { Workspace } from "@/components/workspace/useWorkspace";
import { JOURNAL_PRESETS } from "./journal-presets";
import type { Composer } from "./useComposer";

interface PageActions {
  toggleCaption: () => void;
  /** Opens the window that puts a figure into a slot. */
  assign: (slotIndex: number) => void;
  open: (address: string) => void;
}

/** Everything that "Go to" can find from the composer. */
export function composerDestinations(
  { slots, visiblePanels, change }: Composer,
  { toggle, toggleFocus }: Workspace,
  { toggleCaption, assign, open }: PageActions
): Destination[] {
  return [
    ...slots.map(({ slotIndex, defaultLetter }) => ({
      name: `Panel ${defaultLetter}: ${visiblePanels.find((panel) => panel.slotIndex === slotIndex)?.title ?? "empty"}`,
      detail: "Choose a figure",
      go: () => assign(slotIndex),
    })),
    { name: "Caption", detail: "Tool", go: toggleCaption },
    { name: "Settings", detail: "Tool", go: () => toggle("settings") },
    { name: "Focus", detail: "Tool", go: toggleFocus },
    ...JOURNAL_PRESETS.map(({ value, label }) => ({ name: label, detail: "Journal", go: () => change({ journalPreset: value }) })),
    ...PAGES.map(({ name, address }) => ({ name, detail: "Page", go: () => open(address) })),
  ];
}
