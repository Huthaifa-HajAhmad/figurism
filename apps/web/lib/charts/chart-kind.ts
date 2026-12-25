type Axis = 'x' | 'y';

/** What the editor and the suggestions know about a chart type. Everything that is not named does not apply to it. */
interface ChartKind {
  /** The axes whose ends the user can set. */
  limitedAxes?: readonly Axis[];
  /**
   * Limited axes that cannot be logarithmic. A bar shows its value with its length from 0, and a logarithm has no 0.
   * Coordinates of a PCA are also negative. The other charts here already show logarithms.
   */
  noLogScale?: true;
  /** Compares groups, so a bracket can connect two of them. */
  isComparison?: true;
  /** Has single points, such as genes or variants, that a label can point to. */
  hasFeaturePoints?: true;
  /** Turns numbers into colours. The other charts have a colour for each group. */
  hasColorScale?: true;
  /** A vertical line can mark a limit of the x values. */
  hasXCutoff?: true;
  /** Draws the usual limits of its field until the user switches them off. */
  hasUsualCutoffs?: true;
  /** Has lines whose width the user can set. */
  hasLineWidth?: true;
  /** Needs the full width of a journal page. */
  isWide?: true;
  /** Has no lines behind the data that help to read values. */
  hasNoGrid?: true;
  /** The names beside the plot decide its left side, or the plot is round. So the user cannot set the left margin. */
  hasOwnLeftMargin?: true;
}

const X = ['x'] as const;
const Y = ['y'] as const;
const BOTH = ['x', 'y'] as const;

/** One line for each chart type. The names are the ids of the templates. */
const CHART_KINDS = {
  'bar-chart': { limitedAxes: Y, noLogScale: true, isComparison: true },
  'box-plot': { limitedAxes: Y, isComparison: true },
  'violin-plot': { limitedAxes: Y, isComparison: true },
  'scatter-plot': { limitedAxes: BOTH, hasFeaturePoints: true, hasXCutoff: true },
  'line-chart': { limitedAxes: BOTH, hasLineWidth: true },
  'radar-comparison': { hasOwnLeftMargin: true },
  'composition-breakdown': {},
  heatmap: { hasColorScale: true, isWide: true, hasNoGrid: true },
  'volcano-plot': { limitedAxes: BOTH, noLogScale: true, hasFeaturePoints: true, hasXCutoff: true, hasUsualCutoffs: true },
  'kaplan-meier': { hasLineWidth: true },
  'forest-plot': { hasLineWidth: true, isWide: true, hasNoGrid: true, hasOwnLeftMargin: true },
  'roc-curve': { hasLineWidth: true },
  'manhattan-plot': { limitedAxes: Y, noLogScale: true, hasFeaturePoints: true, hasUsualCutoffs: true, isWide: true },
  'pedigree-tree': { isWide: true, hasNoGrid: true },
  'mutation-lollipop': { hasFeaturePoints: true, isWide: true },
  'embedding-plot': { limitedAxes: BOTH, noLogScale: true, hasFeaturePoints: true, hasXCutoff: true },
  'enrichment-dot-plot': { limitedAxes: X, hasColorScale: true, isWide: true, hasOwnLeftMargin: true },
  oncoprint: { isWide: true, hasNoGrid: true, hasOwnLeftMargin: true },
  'upset-plot': { isWide: true, hasNoGrid: true, hasOwnLeftMargin: true },
} satisfies Record<string, ChartKind>;

export type ChartType = keyof typeof CHART_KINDS;

export const CHART_TYPES = Object.keys(CHART_KINDS) as ChartType[];

/** A saved figure can name a chart type that this version of the app does not have. */
export const isChartType = (id: string): id is ChartType => Object.hasOwn(CHART_KINDS, id);

const kindOf = (chartType: string): ChartKind => (isChartType(chartType) ? CHART_KINDS[chartType] : {});

export const isPedigree = (chartType: string) => chartType === 'pedigree-tree';
export const isLollipop = (chartType: string) => chartType === 'mutation-lollipop';
export const isHeatmap = (chartType: string) => chartType === 'heatmap';
export const isEmbedding = (chartType: string) => chartType === 'embedding-plot';
export const isEnrichment = (chartType: string) => chartType === 'enrichment-dot-plot';
export const isForest = (chartType: string) => chartType === 'forest-plot';
export const isOncoprint = (chartType: string) => chartType === 'oncoprint';
export const isUpset = (chartType: string) => chartType === 'upset-plot';
export const isRadar = (chartType: string) => chartType === 'radar-comparison';

export const isComparison = (chartType: string) => Boolean(kindOf(chartType).isComparison);
export const hasFeaturePoints = (chartType: string) => Boolean(kindOf(chartType).hasFeaturePoints);
export const hasColorScale = (chartType: string) => Boolean(kindOf(chartType).hasColorScale);
export const hasXCutoff = (chartType: string) => Boolean(kindOf(chartType).hasXCutoff);
export const hasUsualCutoffs = (chartType: string) => Boolean(kindOf(chartType).hasUsualCutoffs);
export const hasLineWidth = (chartType: string) => Boolean(kindOf(chartType).hasLineWidth);
export const isWide = (chartType: string) => Boolean(kindOf(chartType).isWide);
export const hasGrid = (chartType: string) => !kindOf(chartType).hasNoGrid;
export const hasLeftMargin = (chartType: string) => !kindOf(chartType).hasOwnLeftMargin;
export const hasAxisLimits = (chartType: string, axis: Axis) => kindOf(chartType).limitedAxes?.includes(axis) ?? false;
export const canUseLogScale = (chartType: string, axis: Axis) => hasAxisLimits(chartType, axis) && !kindOf(chartType).noLogScale;

/** The axis that shows the numbers of a slot. */
export const axisOfSlot = (slot: string) => ({ x: 'x', y: 'y', value: 'y', pvalue: 'y', dim1: 'x', dim2: 'y', ratio: 'x' } as const)[slot];
