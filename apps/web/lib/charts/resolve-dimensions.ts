export interface PresetDimension {
  width: number;
  height: number;
  label?: string;
  badge?: string;
}

export const JOURNAL_DIMENSION_PRESETS: Record<string, PresetDimension> = {
  // Double Column Presets (170mm - 183mm)
  nature_genetics_2col: { width: 720, height: 480, label: "Nature Genetics (183mm)", badge: "183mm" },
  nature_double: { width: 720, height: 480, label: "Nature Genetics (183mm)", badge: "183mm" },
  "nature_genetics-2col": { width: 720, height: 480, label: "Nature Genetics (183mm)", badge: "183mm" },
  "NatureGenetics-2col": { width: 720, height: 480, label: "Nature Genetics (183mm)", badge: "183mm" },

  ajhg_2col: { width: 680, height: 460, label: "AJHG / Cell (174mm)", badge: "174mm" },
  ajhg_double: { width: 680, height: 460, label: "AJHG / Cell (174mm)", badge: "174mm" },
  "ajhg-2col": { width: 680, height: 460, label: "AJHG / Cell (174mm)", badge: "174mm" },
  "AJHG-2col": { width: 680, height: 460, label: "AJHG / Cell (174mm)", badge: "174mm" },

  gim_2col: { width: 700, height: 460, label: "Genetics in Medicine (178mm)", badge: "178mm" },
  gim_double: { width: 700, height: 460, label: "Genetics in Medicine (178mm)", badge: "178mm" },
  "gim-2col": { width: 700, height: 460, label: "Genetics in Medicine (178mm)", badge: "178mm" },

  ajmg_2col: { width: 660, height: 450, label: "AJMG (170mm)", badge: "170mm" },
  "ajmg-2col": { width: 660, height: 450, label: "AJMG (170mm)", badge: "170mm" },

  // 1.5 Column Presets (114mm - 136mm)
  nature_genetics_1_5col: { width: 500, height: 400, label: "Nature Genetics 1.5-Col (120mm)", badge: "120mm" },
  "nature_genetics-1.5col": { width: 500, height: 400, label: "Nature Genetics 1.5-Col (120mm)", badge: "120mm" },
  cell_genomics_1_5col: { width: 460, height: 380, label: "Cell Genomics 1.5-Col (114mm)", badge: "114mm" },
  "cell_genomics-1.5col": { width: 460, height: 380, label: "Cell Genomics 1.5-Col (114mm)", badge: "114mm" },

  // Ultra-Wide Track Presets (183mm, 3:1 aspect ratio for Manhattan & Mutation tracks)
  nature_genetics_track_wide: { width: 720, height: 240, label: "Nature Genetics Wide Track (183mm, 3:1)", badge: "Track (3:1)" },
  "nature_genetics-track-wide": { width: 720, height: 240, label: "Nature Genetics Wide Track (183mm, 3:1)", badge: "Track (3:1)" },

  // Single Column Presets (83mm - 89mm)
  nature_genetics: { width: 345, height: 345, label: "Nature Genetics (89mm)", badge: "89mm" },
  "NatureGenetics-1col": { width: 345, height: 345, label: "Nature Genetics (89mm)", badge: "89mm" },
  single_column: { width: 340, height: 340, label: "Single Column (89mm)", badge: "89mm" },

  ajhg: { width: 330, height: 330, label: "AJHG (85mm)", badge: "85mm" },
  "AJHG-1col": { width: 330, height: 330, label: "AJHG (85mm)", badge: "85mm" },

  gim: { width: 330, height: 330, label: "Genetics in Medicine (86mm)", badge: "86mm" },
  ajmg: { width: 320, height: 320, label: "AJMG (83mm)", badge: "83mm" },
};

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

  if (journalPreset && JOURNAL_DIMENSION_PRESETS[journalPreset]) {
    const preset = JOURNAL_DIMENSION_PRESETS[journalPreset];
    return { width: preset.width, height: preset.height };
  }

  return {
    width: explicitWidth && explicitWidth > 0 ? explicitWidth : fallbackWidth,
    height: explicitHeight && explicitHeight > 0 ? explicitHeight : fallbackHeight,
  };
}
