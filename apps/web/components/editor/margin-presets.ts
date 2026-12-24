import type { EditorStyles } from '@/lib/figures/types';
import { isHeatmap } from './chart-kind';

/** Margins that leave enough room for the labels of a chart type. */
export function autoFitMargins(chartType: string): EditorStyles {
  if (isHeatmap(chartType)) return { marginTop: 45, marginRight: 80, marginBottom: 80, marginLeft: 80 };
  if (chartType === 'forest-plot') return { marginTop: 35, marginRight: 140, marginBottom: 50, marginLeft: 120 };
  return { marginTop: 45, marginRight: 30, marginBottom: 55, marginLeft: 65 };
}
