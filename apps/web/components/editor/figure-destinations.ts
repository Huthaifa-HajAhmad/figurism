import { PAGES, type Destination } from '@/components/workspace/goto-search';
import type { Workspace } from '@/components/workspace/useWorkspace';
import { readLabel } from '@/lib/charts/values';
import type { ChartPlace } from '@/components/papers/useChartPlace';
import type { ChartRecord } from '@/lib/figures/types';
import { figureAddress, JOURNALS } from '@/lib/papers/paper';
import { JOURNAL_PRESETS } from './journal-presets';
import { columnRoles } from './table/column-roles';
import { editorParts } from './TabBar';
import type { FigureEditor } from './useFigureEditor';

/** The figures and journals of the paper. A chart in no paper has a journal of its own. */
function paperDestinations(place: ChartPlace | null, setJournalPreset: FigureEditor['setJournalPreset'], open: (address: string) => void): Destination[] {
  if (!place) return JOURNAL_PRESETS.map(({ value, label }) => ({ name: label, detail: 'Journal', go: () => setJournalPreset(value) }));
  const { paper, change } = place;
  return [
    ...paper.figures.map((figure, index) => ({ name: `Figure ${index + 1}`, detail: 'This paper', go: () => open(figureAddress(paper, figure)) })),
    ...JOURNALS.map(({ value, label }) => ({ name: label, detail: 'Journal', go: () => change(() => ({ journal: value })) })),
  ];
}

/** Everything that "Go to" can find from the editor. */
export function figureDestinations(
  editor: FigureEditor,
  { toggle, toggleFocus, showPart, showRow }: Workspace,
  { library, place }: { library: { charts: ChartRecord[] }; place: ChartPlace | null },
  open: (address: string) => void
): Destination[] {
  const nameColumn = [...columnRoles(editor.template, editor.mappings)].find(([, { kind }]) => kind === 'name')?.[0];
  return [
    { name: 'Table', detail: 'Tool', go: () => toggle('table') },
    { name: 'Fixes', detail: 'Tool', go: () => toggle('fixes') },
    { name: 'Settings', detail: 'Tool', go: () => toggle('settings') },
    { name: 'Focus', detail: 'Tool', go: toggleFocus },
    ...editorParts(editor.chartType).map(({ id, content }) => ({ name: content, detail: 'Settings', go: () => showPart(id) })),
    ...paperDestinations(place, editor.setJournalPreset, open),
    ...(nameColumn ? editor.data : []).flatMap((row, index) => {
      const name = readLabel(row[nameColumn!]);
      return name ? [{ name, detail: `Row ${index + 1}`, go: () => showRow(index) }] : [];
    }),
    ...library.charts.map(({ id, title }) => ({ name: title, detail: 'Chart', go: () => open(`/editor/${id}`) })),
    ...PAGES.map(({ name, address }) => ({ name, detail: 'Page', go: () => open(address) })),
  ];
}
