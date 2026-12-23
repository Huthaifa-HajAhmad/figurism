export type CodeTargetLanguage = 'r-ggalign' | 'python-marsilea';

export interface CodeGeneratorOptions {
  title?: string;
  templateId?: string;
  xKey?: string;
  yKey?: string;
  valKey?: string;
  hasTopDendrogram?: boolean;
  hasLeftDendrogram?: boolean;
  hasBottomTrack?: boolean;
  hasRightTrack?: boolean;
  colorLow?: string;
  colorHigh?: string;
  paletteId?: string;
  fileName?: string;
  journalPreset?: string;
}
