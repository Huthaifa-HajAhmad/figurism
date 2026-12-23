// Charts of the same kind share their controls in the editor.

export const isPedigree = (chartType: string) => ['pedigree-tree', 'pedigree'].includes(chartType);

export const isLollipop = (chartType: string) => ['mutation-lollipop', 'lollipop'].includes(chartType);

export const isHeatmap = (chartType: string) => ['heatmap', 'clustered-heatmap'].includes(chartType);

/** Charts that compare groups, so a bracket can connect two of them. */
export const isComparison = (chartType: string) => ['bar-chart', 'box-plot', 'violin-plot'].includes(chartType);

/** Charts with single points, such as genes or variants, that a label can point to. */
export const hasFeaturePoints = (chartType: string) =>
  ['volcano-plot', 'manhattan-plot', 'mutation-lollipop', 'scatter-plot'].includes(chartType);

export const isCartesian = (chartType: string) => !isPedigree(chartType) && !isHeatmap(chartType);

/** Charts that need the full width of a journal page. */
export const isWide = (chartType: string) =>
  ['pedigree-tree', 'mutation-lollipop', 'manhattan-plot', 'heatmap', 'forest-plot'].includes(chartType);
