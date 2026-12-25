import type { EditorStyles } from '@/lib/figures/types';
import { UPSET_BOTTOM_MARGIN } from '@/components/charts/frame-layout';
import { isHeatmap, isUpset } from '@/lib/charts/chart-kind';

/** The bottom margin of a chart before the user changes it. */
export const usualBottomMargin = (chartType: string) => (isUpset(chartType) ? UPSET_BOTTOM_MARGIN : 55);

/** Margins that leave enough room for the labels of a chart type. */
export function autoFitMargins(chartType: string): EditorStyles {
  if (isHeatmap(chartType)) return { marginTop: 45, marginRight: 80, marginBottom: 80, marginLeft: 80 };
  if (chartType === 'forest-plot') return { marginTop: 35, marginRight: 140, marginBottom: 50 };
  return { marginTop: 45, marginRight: 30, marginBottom: usualBottomMargin(chartType), marginLeft: 65 };
}
