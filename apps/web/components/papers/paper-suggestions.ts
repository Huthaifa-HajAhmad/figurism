import { groupColor } from '@/components/charts/chart-frame';
import { layOutFigure } from '@/components/composer/composition';
import { chartGroups, coloredSlot, namesInColorOrder } from '@/lib/charts/groups';
import { orderNames } from '@/lib/charts/name-order';
import { findDrawn, readOncoprint, USUAL_GENES } from '@/lib/charts/oncoprint';
import { withPaperColors } from '@/lib/color/paper-colors';
import type { CompositePanelSlot, SavedFigure } from '@/lib/figures/types';
import type { Paper, PaperFigure } from '@/lib/papers/paper';
import { inferColumnTypes } from '@/lib/parser/column-inference';
import { suggestFigures, type FigureSuggestion } from '@/lib/templates/suggest-figures';
import type { SuggestableTable } from '@/lib/templates/table-facts';

/** A panel of the paper with the figure that shows it. */
interface Place {
  figure: PaperFigure;
  /** For example "Figure 2, panel B". */
  name: string;
  panel: CompositePanelSlot;
  chart: SavedFigure;
  /** The color of each group, as the panel draws it. */
  colors: Map<string, string>;
}

/** Something that the user can look at next. The app never changes anything here by itself. */
export interface PaperSuggestion {
  id: string;
  title: string;
  reason: string;
  /** Where the user can look at it: a chart, a figure of the paper, or a new chart from a table. */
  target: { kind: 'chart'; name: string; chartId: string; figure: PaperFigure } | { kind: 'figure'; name: string; figure: PaperFigure } | { kind: 'new chart'; name: string; chart: SavedFigure; suggestion: FigureSuggestion };
}

/** The names that a reader sees. An oncoprint leaves out the genes with the fewest changes, and some kinds of change with them. */
function drawnNames({ templateId, data, columnMappings, styles }: CompositePanelSlot): string[] {
  const names = chartGroups(templateId, data, columnMappings);
  if (templateId !== 'oncoprint' || names.length === 0) return names;
  const { sample, gene, change } = columnMappings;
  const table = readOncoprint(data, { sample, gene, change }, styles.maxGenes ?? USUAL_GENES);
  return findDrawn(table, table.samples).kinds;
}

/** The colors of a mutation lollipop have a fixed meaning that the user cannot change, so they are not compared. */
function colorsOf(panel: CompositePanelSlot, paletteId: string | null, shared?: Record<string, string>): Map<string, string> {
  const { templateId, data, columnMappings, styles } = panel;
  const drawn = new Set(drawnNames(panel));
  const groups = orderNames(namesInColorOrder(templateId, data, columnMappings), styles.nameOrder?.[coloredSlot(templateId, columnMappings) ?? '']);
  const colorOf = groupColor({ ...withPaperColors(templateId, styles, paletteId), ...(shared && { groupColors: shared }) });
  return new Map(groups.map((name, i): [string, string] => [name, colorOf(name, i)]).filter(([name]) => drawn.has(name)));
}

/** All panels with a chart of the user, in the order of the paper. An example says nothing about the paper. */
function findPlaces(paper: Paper, charts: SavedFigure[]): Place[] {
  return paper.figures.flatMap((figure, index) => {
    const { visiblePanels, slots, legend } = layOutFigure(paper, figure, charts);
    return visiblePanels.flatMap((panel): Place[] => {
      const chart = charts.find(({ id }) => id === panel.figureId);
      if (!chart || panel.isExample) return [];
      const name = `Figure ${index + 1}${slots.length > 1 ? `, panel ${panel.letter}` : ''}`;
      return [{ figure, name, panel, chart, colors: colorsOf(panel, paper.paletteId, legend?.colors) }];
    });
  });
}

/** Names that mean something else in every table, such as "yes" or "1". They belong together only when their columns have the same name. */
const VAGUE_NAME = /^([\W\d]*|.|yes|no|true|false|none|other|unknown|high|medium|low|mild|moderate|severe|positive|negative|group \w+)$/i;

const columnOfGroups = ({ templateId, columnMappings }: CompositePanelSlot) => columnMappings[coloredSlot(templateId, columnMappings) ?? ''] ?? '';

/** The same group with two colors in one paper can mislead a reader. All groups of the same two panels are one suggestion. */
function suggestColors(places: Place[]): PaperSuggestion[] {
  const found = new Map<string, { first: Place; second: Place; names: string[] }>();
  const firstPlaces = new Map<string, Place>();
  for (const place of places) {
    for (const [name, color] of place.colors) {
      const key = JSON.stringify(VAGUE_NAME.test(name) ? [name, columnOfGroups(place.panel)] : [name]);
      const first = firstPlaces.get(key);
      if (!first) {
        firstPlaces.set(key, place);
      } else if (first.colors.get(name)!.toLowerCase() !== color.toLowerCase()) {
        const id = `colors ${first.panel.id} ${place.panel.id}`;
        const known = found.get(id) ?? { first, second: place, names: [] };
        found.set(id, known);
        known.names.push(name);
      }
    }
  }
  return [...found].map(([id, { first, second, names }]) => {
    const listed = names.slice(0, 3).map((name) => `"${name}"`).join(', ') + (names.length > 3 ? ` and ${names.length - 3} more` : '');
    return {
      id, title: 'Give the same groups the same colors',
      reason: `${listed} ${names.length === 1 ? 'has' : 'have'} one color in ${first.name} and another one in ${second.name}. A reader can take them for different groups.`,
      target: { kind: 'chart', name: second.name, chartId: second.chart.id, figure: second.figure },
    };
  });
}

const isSameRow = (a: unknown[], b: unknown[]) => a.length === b.length && a.every((cell, i) => cell === b[i]);

function isSameTable({ dataSnapshot: a }: SavedFigure, { dataSnapshot: b }: SavedFigure): boolean {
  return a === b || (a.rows.length === b.rows.length && isSameRow(a.headers, b.headers) && a.rows.every((row, i) => isSameRow(row, b.rows[i])) &&
    // The drawing of a family can differ although its table is the same.
    JSON.stringify(a.canvasData) === JSON.stringify(b.canvasData));
}

/** The columns that a chart shows. The same columns can have other roles in another kind of chart. */
const shownColumns = ({ panel: { columnMappings } }: Place) => [...new Set(Object.values(columnMappings).filter(Boolean))].sort();

/** In one kind of chart, columns that change places give another result, such as the parts of each cohort and the cohorts of each part. */
const hasOtherRoles = ({ panel: a }: Place, { panel: b }: Place) =>
  a.templateId === b.templateId && Object.keys({ ...a.columnMappings, ...b.columnMappings }).some((slot) => (a.columnMappings[slot] || '') !== (b.columnMappings[slot] || ''));

/** Two panels with the same columns of the same table look like two results. */
function suggestRepeated(places: Place[]): PaperSuggestion[] {
  return places.flatMap((second, i): PaperSuggestion[] => {
    const columns = shownColumns(second);
    const first = places.slice(0, i).find((place) =>
      place.chart.id === second.chart.id || (columns.length > 0 && isSameRow(shownColumns(place), columns) && !hasOtherRoles(place, second) && isSameTable(place.chart, second.chart)));
    if (!first) return [];
    const what = first.chart.id === second.chart.id ? 'the same chart' : `${columns.map((column) => `"${column}"`).join(', ')} of the same table`;
    return [{
      id: `repeated ${first.panel.id} ${second.panel.id}`, title: 'Check if both panels are needed',
      reason: `${first.name} and ${second.name} show ${what}. A reader can take them for two results.`,
      target: { kind: 'figure', name: second.name, figure: second.figure },
    }];
  });
}

/** The columns of each table with their types. A large table takes a second, and the user can open the window again. */
const knownTables = new WeakMap<SavedFigure['dataSnapshot'], SuggestableTable>();

function readTable({ dataSnapshot }: SavedFigure): SuggestableTable {
  const { headers, rows, canvasData } = dataSnapshot;
  const table = knownTables.get(dataSnapshot) ?? { headers, rows, canvasData, columns: inferColumnTypes(headers, rows) };
  knownTables.set(dataSnapshot, table);
  return table;
}

/** The first fitting figure of each table with a column that no chart of the user shows yet, also none that is outside of the paper. */
function suggestCharts(places: Place[], charts: SavedFigure[]): PaperSuggestion[] {
  const tables = places.map(({ chart }) => chart).filter((chart, i, all) => all.findIndex((other) => isSameTable(other, chart)) === i);
  return tables.flatMap((chart): PaperSuggestion[] => {
    const drawn = charts.filter((other) => isSameTable(other, chart));
    const shown = new Set(drawn.flatMap(({ editorState }) => Object.values(editorState.columnMappings)));
    const suggestion = suggestFigures(readTable(chart)).find(({ template, mappings }) =>
      drawn.every(({ templateId }) => templateId !== template.id) && Object.values(mappings).some((column) => !shown.has(column)));
    if (!suggestion) return [];
    const { name } = places.find((place) => place.chart === chart)!;
    return [{ id: `new ${chart.id}`, title: `Add a second figure: ${suggestion.template.name}`, reason: `The table of ${name} can also show this. ${suggestion.reason}`, target: { kind: 'new chart', name, chart, suggestion } }];
  });
}

/** Looks at all charts of a paper and suggests what the user could do next. */
export function suggestForPaper(paper: Paper, charts: SavedFigure[]): PaperSuggestion[] {
  const places = findPlaces(paper, charts);
  return [...suggestColors(places), ...suggestRepeated(places), ...suggestCharts(places, charts)];
}
