import type { EditorStyles } from '@/lib/figures/types';
import { isHeatmap, isPedigree } from './chart-kind';

/** Margins that leave enough room for the labels of a chart type. */
export function autoFitMargins(chartType: string): EditorStyles {
  if (isPedigree(chartType)) {
    return { marginTop: 50, marginRight: 35, marginBottom: 45, marginLeft: 55, symbolSize: 32 };
  }
  if (isHeatmap(chartType)) return { marginTop: 45, marginRight: 80, marginBottom: 80, marginLeft: 80 };
  if (chartType === 'forest-plot') return { marginTop: 35, marginRight: 140, marginBottom: 50, marginLeft: 120 };
  return { marginTop: 45, marginRight: 30, marginBottom: 55, marginLeft: 65 };
}
