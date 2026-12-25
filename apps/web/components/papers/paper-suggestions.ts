import { groupColor } from '@/components/charts/chart-frame';
import { layOutFigure } from '@/components/composer/composition';
import { chartGroups, coloredSlot } from '@/lib/charts/groups';
import { orderNames } from '@/lib/charts/name-order';
import { withPaperColors } from '@/lib/color/paper-colors';
import type { CompositePanelSlot, SavedFigure } from '@/lib/figures/types';
import type { Paper, PaperFigure } from '@/lib/papers/paper';
import { inferColumnTypes } from '@/lib/parser/column-inference';
import { suggestFigures, type FigureSuggestion } from '@/lib/templates/suggest-figures';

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
  target: { kind: 'chart'; name: string; chartId: string; figure: PaperFigure } | { kind: 'figure'; name: string; figure: PaperFigure } | { kind: 'new chart'; chart: SavedFigure; suggestion: FigureSuggestion };
}

function colorsOf({ templateId, data, columnMappings, styles }: CompositePanelSlot, paletteId: string | null, shared?: Record<string, string>): Map<string, string> {
  const groups = orderNames(chartGroups(templateId, data, columnMappings), styles.nameOrder?.[coloredSlot(templateId, columnMappings) ?? '']);
  const colorOf = groupColor({ ...withPaperColors(templateId, styles, paletteId), ...(shared && { groupColors: shared }) });
  return new Map(groups.map((name, i) => [name, colorOf(name, i)]));
}

/** All panels with a chart of the user, in the order of the paper. An example says nothing about the paper. */
function findPlaces(paper: Paper, charts: SavedFigure[]): Place[] {
  return paper.figures.flatMap((figure, index) => {
    const { visiblePanels, legend } = layOutFigure(paper, figure, charts);
    return visiblePanels.flatMap((panel): Place[] => {
      const chart = charts.find(({ id }) => id === panel.figureId);
      if (!chart || panel.isExample) return [];
      const name = `Figure ${index + 1}${visiblePanels.length > 1 ? `, panel ${panel.letter}` : ''}`;
      return [{ figure, name, panel, chart, colors: colorsOf(panel, paper.paletteId, legend?.colors) }];
    });
  });
}

/** Names that mean something else in every table, such as "yes" or "1". They belong together only when their columns have the same name. */
const VAGUE_NAME = /^(\W*\d+\W*|.|yes|no|true|false|other|unknown|high|low|positive|negative|group \w+)$/i;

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
  return a === b || (a.rows.length === b.rows.length && isSameRow(a.headers, b.headers) && a.rows.every((row, i) => isSameRow(row, b.rows[i])));
}

/** The columns that a chart shows. The same columns can have other roles in another kind of chart. */
const shownColumns = ({ panel: { columnMappings } }: Place) => [...new Set(Object.values(columnMappings).filter(Boolean))].sort();

/** Two panels with the same columns of the same table look like two results. */
function suggestRepeated(places: Place[]): PaperSuggestion[] {
  return places.flatMap((second, i): PaperSuggestion[] => {
    const columns = shownColumns(second);
    const first = places.slice(0, i).find((place) =>
      place.chart.id === second.chart.id || (columns.length > 0 && isSameRow(shownColumns(place), columns) && isSameTable(place.chart, second.chart)));
    if (!first) return [];
    const what = first.chart.id === second.chart.id ? 'the same chart' : `${columns.map((column) => `"${column}"`).join(', ')} of the same table`;
    return [{
      id: `repeated ${first.panel.id} ${second.panel.id}`, title: 'Check if both panels are needed',
      reason: `${first.name} and ${second.name} show ${what}. A reader can take them for two results.`,
      target: { kind: 'figure', name: second.name, figure: second.figure },
    }];
  });
}

/** The first fitting figure of each table that no chart of the user shows yet, also none that is outside of the paper. */
function suggestCharts(places: Place[], charts: SavedFigure[]): PaperSuggestion[] {
  const tables = places.map(({ chart }) => chart).filter((chart, i, all) => all.findIndex((other) => isSameTable(other, chart)) === i);
  return tables.flatMap((chart): PaperSuggestion[] => {
    const { headers, rows, canvasData } = chart.dataSnapshot;
    const drawn = charts.filter((other) => isSameTable(other, chart)).map(({ templateId }) => templateId);
    const suggestion = suggestFigures({ headers, rows, canvasData, columns: inferColumnTypes(headers, rows) }).find(({ template }) => !drawn.includes(template.id));
    if (!suggestion) return [];
    const { name } = places.find((place) => place.chart === chart)!;
    return [{ id: `new ${chart.id}`, title: `Add a second figure: ${suggestion.template.name}`, reason: `The table of ${name} can also show this. ${suggestion.reason}`, target: { kind: 'new chart', chart, suggestion } }];
  });
}

/** Looks at all charts of a paper and suggests what the user could do next. */
export function suggestForPaper(paper: Paper, charts: SavedFigure[]): PaperSuggestion[] {
  const places = findPlaces(paper, charts);
  return [...suggestColors(places), ...suggestRepeated(places), ...suggestCharts(places, charts)];
}
