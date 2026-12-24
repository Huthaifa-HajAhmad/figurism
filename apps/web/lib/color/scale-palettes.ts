import { isHeatmap } from '@/components/editor/chart-kind';
import { COLOR_PALETTES, type ColorPalette } from './palettes';

interface ScaleStyles {
  paletteId?: string;
  colorMidpoint?: number;
}

/** Only a heatmap has a middle point. The setting stays when the user changes to another chart. */
export const scaleSettings = (chartType: string, { paletteId, colorMidpoint }: ScaleStyles): ScaleStyles =>
  isHeatmap(chartType) ? { paletteId, colorMidpoint } : { paletteId };

/**
 * The palettes for a chart that turns numbers into colours, such as a heatmap. Without a middle point the colours go
 * from light to dark or back. With one, they get stronger in two directions. Colours for separate groups have no order.
 */
export function scalePalettes({ colorMidpoint }: ScaleStyles): ColorPalette[] {
  const category = colorMidpoint === undefined ? 'sequential' : 'diverging';
  return COLOR_PALETTES.filter((palette) => palette.category === category);
}

/** The palette that is drawn: the choice of the user, or the first one when there is no choice that fits. */
export function scalePalette(styles: ScaleStyles): ColorPalette {
  const palettes = scalePalettes(styles);
  return palettes.find(({ id }) => id === styles.paletteId) ?? palettes[0];
}
