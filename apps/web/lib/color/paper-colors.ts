import { hasColorScale } from '@/components/editor/chart-kind';
import type { EditorStyles } from '@/lib/figures/types';
import { getPalette } from './palettes';
import { scalePalettes, scaleSettings } from './scale-palettes';

/**
 * The styles of a chart in a paper with its own colours. The chart keeps its colours in its own settings,
 * so they come back when the paper has no colours any more.
 */
export function withPaperColors(templateId: string, styles: EditorStyles, paletteId: string | null | undefined): EditorStyles {
  if (!paletteId) return styles;
  // Colours for separate groups cannot show the values of a chart with a color scale, so it then keeps its own palette.
  const fits = !hasColorScale(templateId) || scalePalettes(scaleSettings(templateId, styles)).some(({ id }) => id === paletteId);
  return fits ? { ...styles, paletteId, colors: getPalette(paletteId).colors } : styles;
}
