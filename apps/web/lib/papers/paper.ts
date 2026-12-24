import type { SavedFigure } from '@/lib/figures/types';
import type { Saved } from '@/lib/storage/local-copies';
import type { PanelRef, PaperContent, PaperFigure } from './schema';

export type { PanelRef, PaperFigure } from './schema';

/** A paper: its numbered figures, one journal and one set of colours. */
export interface Paper extends PaperContent, Saved {}

export type Journal = Paper['journal'];

export const JOURNALS: { value: Journal; label: string }[] = [
  { value: 'nature_genetics', label: 'Nature Genetics' },
  { value: 'ajhg', label: 'AJHG' },
  { value: 'gim', label: 'Genetics in Medicine' },
  { value: 'ajmg', label: 'AJMG' },
  { value: 'bmc', label: 'Genome Medicine and other BMC journals' },
  { value: 'plos', label: 'PLOS Genetics and other PLOS journals' },
];

export const journalName = (journal: Journal) => JOURNALS.find(({ value }) => value === journal)!.label;

/** The name of the size in `resolve-dimensions.ts`. */
export const sizeOf = (journal: Journal, { columns }: Pick<PaperFigure, 'columns'>) => (columns === 'two' ? `${journal}_2col` : journal);

const createId = (kind: string) => `${kind}_${Math.random().toString(36).slice(2, 9)}_${Date.now().toString(36)}`;

export function createPaperFigure(changes: Partial<PaperFigure> = {}): PaperFigure {
  return {
    id: createId('page'),
    layoutGrid: '1x2',
    columns: 'two',
    gap: 16,
    canvasHeight: 330,
    splitRatioRow: 0.5,
    splitRatioCol: 0.5,
    panelLetterFormat: 'a',
    panelLetterFontSize: 14,
    panelLetterFontFamily: 'sans',
    sharedLegend: false,
    captionIntroduction: '',
    panels: [],
    ...changes,
  };
}

export function createPaper(title: string, journal: Journal): Paper {
  const now = new Date().toISOString();
  return { id: createId('paper'), title, journal, paletteId: null, figures: [createPaperFigure()], createdAt: now, updatedAt: now };
}

export const createPanel = (slotIndex: number, source: Pick<PanelRef, 'chartId' | 'exampleId'>): PanelRef => ({ id: createId('panel'), slotIndex, ...source });

/** A chart of its own size becomes a figure with one panel. */
export function createFigureOfChart(chart: Pick<SavedFigure, 'id' | 'journalPreset'>, height: number): PaperFigure {
  return createPaperFigure({
    layoutGrid: '1x1', columns: /_(2col|track_wide)$/.test(chart.journalPreset) ? 'two' : 'one', canvasHeight: height,
    panels: [createPanel(0, { chartId: chart.id })],
  });
}

/** The first empty figure of a new paper is replaced. Else the figure comes at the end. */
export function addFigure(paper: Paper, figure: PaperFigure): Paper {
  const isEmpty = paper.figures.length === 1 && paper.figures[0].panels.length === 0;
  return { ...paper, figures: isEmpty ? [figure] : [...paper.figures, figure] };
}

/** Moves a figure to another place, so it gets another number. */
export function moveFigure(figures: PaperFigure[], id: string, step: 1 | -1): PaperFigure[] {
  const from = figures.findIndex((figure) => figure.id === id);
  const to = from + step;
  if (to < 0 || to >= figures.length) return figures;
  const moved = [...figures];
  [moved[from], moved[to]] = [moved[to], moved[from]];
  return moved;
}

/** Where a chart is used. */
export interface FoundChart { paper: Paper; figure: PaperFigure; number: number }

/** Two figures can use the same chart. Then the figure that the user comes from wins. */
export function findChart(papers: Paper[], chartId: string | undefined, figureId?: string): FoundChart | null {
  if (!chartId) return null;
  const places = papers.flatMap((paper) => paper.figures.flatMap((figure, index) =>
    figure.panels.some((panel) => panel.chartId === chartId) ? [{ paper, figure, number: index + 1 }] : []
  ));
  return places.find(({ figure }) => figure.id === figureId) ?? places[0] ?? null;
}

/** The charts that are in no paper. Nothing has to be stored for that, so no chart can get lost. */
export function findUnsorted<Chart extends { id: string }>(papers: Paper[], charts: Chart[]): Chart[] {
  const used = new Set(papers.flatMap(({ figures }) => figures.flatMap(({ panels }) => panels.map(({ chartId }) => chartId))));
  return charts.filter(({ id }) => !used.has(id));
}

export const paperName = ({ title }: Pick<Paper, 'title'>) => title.trim() || 'Untitled paper';

export const figureAddress = (paper: Pick<Paper, 'id'>, figure: Pick<PaperFigure, 'id'>) => `/papers/${paper.id}/${figure.id}`;

/** The page address of a chart. With a figure, the editor knows where the user comes from. */
export const chartAddress = (chartId: string, figure?: Pick<PaperFigure, 'id'>) => `/editor/${chartId}${figure ? `?page=${figure.id}` : ''}`;
