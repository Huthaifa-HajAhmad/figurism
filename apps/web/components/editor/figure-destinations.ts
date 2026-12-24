import { PAGES, type Destination } from '@/components/workspace/goto-search';
import type { Workspace } from '@/components/workspace/useWorkspace';
import type { SavedFigure } from '@/lib/figures/types';
import { JOURNAL_PRESETS } from './journal-presets';
import { editorParts } from './TabBar';
import type { FigureEditor } from './useFigureEditor';

/** Everything that "Go to" can find from the editor. */
export function figureDestinations(
  editor: FigureEditor,
  { toggle, toggleFocus, showPart }: Workspace,
  figures: SavedFigure[],
  open: (address: string) => void
): Destination[] {
  return [
    { name: 'Table', detail: 'Tool', go: () => toggle('table') },
    { name: 'Settings', detail: 'Tool', go: () => toggle('settings') },
    { name: 'Focus', detail: 'Tool', go: toggleFocus },
    ...editorParts(editor.chartType).map(({ id, content }) => ({ name: content, detail: 'Settings', go: () => showPart(id) })),
    ...JOURNAL_PRESETS.map(({ value, label }) => ({ name: label, detail: 'Journal', go: () => editor.setJournalPreset(value) })),
    ...figures.map(({ id, title }) => ({ name: title, detail: 'Figure', go: () => open(`/editor/${id}`) })),
    ...PAGES.map(({ name, address }) => ({ name, detail: 'Page', go: () => open(address) })),
  ];
}
