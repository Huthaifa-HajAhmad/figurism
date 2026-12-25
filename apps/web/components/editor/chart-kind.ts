// Charts of the same kind share their controls in the editor.

export const isPedigree = (chartType: string) => ['pedigree-tree', 'pedigree'].includes(chartType);

export const isLollipop = (chartType: string) => ['mutation-lollipop', 'lollipop'].includes(chartType);

export const isHeatmap = (chartType: string) => ['heatmap', 'clustered-heatmap'].includes(chartType);

/** Charts that compare groups, so a bracket can connect two of them. */
export const isComparison = (chartType: string) => ['bar-chart', 'box-plot', 'violin-plot'].includes(chartType);

/** Charts with single points, such as genes or variants, that a label can point to. */
export const hasFeaturePoints = (chartType: string) =>
  ['volcano-plot', 'manhattan-plot', 'mutation-lollipop', 'scatter-plot', 'embedding-plot'].includes(chartType);

export const isEmbedding = (chartType: string) => chartType === 'embedding-plot';

export const isEnrichment = (chartType: string) => chartType === 'enrichment-dot-plot';

export const isForest = (chartType: string) => chartType === 'forest-plot';

export const isOncoprint = (chartType: string) => chartType === 'oncoprint';

export const isUpset = (chartType: string) => chartType === 'upset-plot';

export const isRadar = (chartType: string) => ['radar', 'radar-comparison'].includes(chartType);

/** Charts that turn numbers into colours. The other charts have a colour for each group. */
export const hasColorScale = (chartType: string) => isHeatmap(chartType) || isEnrichment(chartType);

/** Charts with lines behind the data that help to read values. */
export const hasGrid = (chartType: string) => ![isPedigree, isHeatmap, isForest, isOncoprint, isUpset].some((isKind) => isKind(chartType));

/** Charts where the names beside the plot decide its left side, or where the plot is round. */
export const hasLeftMargin = (chartType: string) => ![isForest, isEnrichment, isOncoprint, isUpset, isRadar].some((isKind) => isKind(chartType));

/** Charts where a vertical line can mark a limit of the x values. */
export const hasXCutoff = (chartType: string) => ['volcano-plot', 'scatter-plot', 'embedding-plot'].includes(chartType);

/** Charts that draw the usual limits of their field until the user switches them off. */
export const hasUsualCutoffs = (chartType: string) => ['volcano-plot', 'manhattan-plot'].includes(chartType);

/** Charts that need the full width of a journal page. */
export const isWide = (chartType: string) =>
  ['pedigree-tree', 'mutation-lollipop', 'manhattan-plot', 'heatmap', 'forest-plot', 'enrichment-dot-plot', 'oncoprint', 'upset-plot'].includes(chartType);

const LIMITED_AXES: Record<string, string> = {
  'bar-chart': 'y', 'box-plot': 'y', 'violin-plot': 'y', 'manhattan-plot': 'y', 'scatter-plot': 'xy', 'line-chart': 'xy', 'volcano-plot': 'xy',
  'embedding-plot': 'xy', 'enrichment-dot-plot': 'x',
};

/** Charts where the user can set the ends of an axis. */
export const hasAxisLimits = (chartType: string, axis: 'x' | 'y') => LIMITED_AXES[chartType]?.includes(axis) ?? false;

/**
 * A bar shows its value with its length from 0, and a logarithm has no 0. Coordinates of a PCA are also negative.
 * The other charts here already show logarithms.
 */
export const canUseLogScale = (chartType: string, axis: 'x' | 'y') =>
  hasAxisLimits(chartType, axis) && !['bar-chart', 'volcano-plot', 'manhattan-plot', 'embedding-plot'].includes(chartType);

/** The axis that shows the numbers of a slot. */
export const axisOfSlot = (slot: string) => ({ x: 'x', y: 'y', value: 'y', pvalue: 'y', dim1: 'x', dim2: 'y', ratio: 'x' } as const)[slot];
