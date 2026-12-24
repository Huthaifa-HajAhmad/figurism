/** Width and height in millimetres: the column widths that the journals print. */
const JOURNAL_SIZES_MM: Record<string, [width: number, height: number]> = {
  // Two columns
  nature_genetics_2col: [183, 122],
  ajhg_2col: [174, 118],
  gim_2col: [178, 117],
  ajmg_2col: [170, 116],
  bmc_2col: [170, 118],
  plos_2col: [190, 127],

  // One and a half columns
  nature_genetics_1_5col: [120, 96],
  cell_genomics_1_5col: [114, 94],

  // Wide and low, for plots along the genome
  nature_genetics_track_wide: [183, 61],

  // One column
  nature_genetics: [89, 89],
  ajhg: [85, 85],
  gim: [86, 86],
  ajmg: [83, 83],
  bmc: [85, 85],
  // PLOS allows every width up to 190 mm, and its text column is 132 mm wide.
  plos: [132, 99],
};

/** Browsers and SVG files count 96 pixels for each inch (25.4 mm). */
const PIXELS_PER_MM = 96 / 25.4;
/** Printers count 72 points for each inch. */
export const PIXELS_PER_POINT = 96 / 72;

export const pxToMm = (pixels: number) => Number((pixels / PIXELS_PER_MM).toFixed(2));

/** For example "183 mm wide, 122 mm high". */
export const describeSize = ({ width, height }: { width: number; height: number }) =>
  `${Math.round(pxToMm(width))} mm wide, ${Math.round(pxToMm(height))} mm high`;

/** Describes the printed size of a journal preset, for example "183 × 122 mm". */
export function sizeLabel(journalPreset: string): string {
  const size = JOURNAL_SIZES_MM[journalPreset];
  return size ? `${size[0]} × ${size[1]} mm` : 'Custom size';
}

/**
 * Resolves width and height consistently across D3 scales, SvgCanvas, and composite layout
 */
export function resolveChartDimensions(
  journalPreset?: string,
  explicitWidth?: number,
  explicitHeight?: number,
  fallbackWidth = 700,
  fallbackHeight = 450
): { width: number; height: number } {
  if (explicitWidth && explicitWidth > 0 && explicitHeight && explicitHeight > 0) {
    return { width: explicitWidth, height: explicitHeight };
  }

  const size = journalPreset && JOURNAL_SIZES_MM[journalPreset];
  if (size) {
    return { width: Math.round(size[0] * PIXELS_PER_MM), height: Math.round(size[1] * PIXELS_PER_MM) };
  }

  return {
    width: explicitWidth && explicitWidth > 0 ? explicitWidth : fallbackWidth,
    height: explicitHeight && explicitHeight > 0 ? explicitHeight : fallbackHeight,
  };
}
