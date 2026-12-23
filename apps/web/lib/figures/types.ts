export interface EditorStyles {
  // Global & Typography
  fontSize?: number;
  fontFamily?: string;
  paletteId?: string;
  colors?: string[];
  
  // Title & Caption & Panel Letter
  title?: string;
  titleFontSize?: number;
  titleColor?: string;
  panelLetter?: string; // e.g. "(A)", "(B)", "Fig 1A"
  subtitle?: string;

  // X Axis & Ticks
  xAxisTitle?: string;
  xAxisFontSize?: number;
  xAxisColor?: string;
  xTickFontSize?: number;
  xTickColor?: string;
  xTickRotation?: number; // 0, -35, -45, -90
  showXAxisLine?: boolean;
  showXTicks?: boolean;

  // Y Axis & Ticks
  yAxisTitle?: string;
  yAxisFontSize?: number;
  yAxisColor?: string;
  yTickFontSize?: number;
  yTickColor?: string;
  yTickFormat?: 'decimal' | 'scientific' | 'percentage';
  showYAxisLine?: boolean;
  showYTicks?: boolean;

  // Geometry & Pedigree
  pointRadius?: number; // 2 to 12
  pointOpacity?: number; // 0.1 to 1.0
  barRadius?: number; // 0 to 8
  lineWidth?: number; // 1 to 4
  symbolSize?: number; // 18 to 48 (Pedigree symbols)
  showGenotypes?: boolean;
  showPhenotypes?: boolean;
  showSymbolLegend?: boolean;

  // Lines & Grid
  showGrid?: boolean;
  gridColor?: string;
  gridStyle?: 'dashed' | 'solid';
  thresholdY?: number; // e.g. 1.301 for p=0.05
  thresholdX?: number; // e.g. 1.0 for 2-fold change
  thresholdColor?: string;
  showThresholds?: boolean;

  // Margins
  marginTop?: number;
  marginRight?: number;
  marginBottom?: number;
  marginLeft?: number;

  // Legend
  showLegend?: boolean;
  legendPosition?: 'right' | 'bottom' | 'top';

  // Annotations
  annotations?: FigureAnnotation[];
}


export interface BaseAnnotation {
  id: string;
  type: 'bracket' | 'callout' | 'text' | 'region';
}

export interface SignificanceBracketAnnotation extends BaseAnnotation {
  type: 'bracket';
  group1: string; // Left categorical group or X value
  group2: string; // Right categorical group or X value
  yElevation: number; // Pixels above top bar or Y value offset
  label: string; // "***", "**", "*", "ns", "p = 0.003"
  color?: string;
  fontSize?: number;
}

export interface CalloutPinAnnotation extends BaseAnnotation {
  type: 'callout';
  featureId: string; // Unique row key or feature name (e.g. "TP53")
  xVal?: number | string;
  yVal?: number;
  customLabel?: string; // Custom label or defaults to featureId
  dx: number; // Offset X in px
  dy: number; // Offset Y in px
  color?: string;
  fontSize?: number;
}

export interface TextLabelAnnotation extends BaseAnnotation {
  type: 'text';
  text: string;
  xPercent: number; // 0 to 100% of inner plot canvas
  yPercent: number; // 0 to 100% of inner plot canvas
  fontSize?: number;
  fontWeight?: 'normal' | 'bold';
  color?: string;
  backgroundColor?: string;
}

export interface RegionHighlightAnnotation extends BaseAnnotation {
  type: 'region';
  label?: string;
  xMinPercent?: number; // 0 to 100%
  xMaxPercent?: number;
  yMinPercent?: number;
  yMaxPercent?: number;
  fillColor?: string;
  fillOpacity?: number;
}

export type FigureAnnotation = 
  | SignificanceBracketAnnotation 
  | CalloutPinAnnotation 
  | TextLabelAnnotation 
  | RegionHighlightAnnotation;

export interface FigureDataSnapshot {
  headers: string[];
  rows: unknown[][];
  fileName?: string;
  summaryStats?: Record<string, unknown>;
}

export interface FigureEditorState {
  columnMappings: Record<string, string>;
  styles: EditorStyles;
  annotations?: FigureAnnotation[];
  zoom: number;
}

export interface SavedFigure {
  id: string;
  title: string;
  templateId: string;
  journalPreset: string;
  createdAt: string;
  updatedAt: string;
  thumbnailSvg?: string;
  dataSnapshot: FigureDataSnapshot;
  editorState: FigureEditorState;
  userId?: string;
}

export type MultiPanelLayoutGrid = 
  | '1x2' 
  | '2x1' 
  | '2x2' 
  | '1_top_2_bottom' 
  | '2_top_1_bottom' 
  | '2x3'
  | '3x1'
  | '1x3'
  | '3x2'
  | 'genomics_trio_legend'
  | '1_track_2_bottom';

export type PanelLetterFormat = 
  | '(A)' 
  | 'A' 
  | 'Fig. 1A' 
  | 'a' 
  | 'A.' 
  | 'Panel A' 
  | '[A]' 
  | '(a)';

export interface CompositePanelSlot {
  id: string;
  slotIndex: number;
  letter: string; // e.g. "(A)", "(B)", custom override
  figureId?: string;
  templateId: string;
  title?: string;
  captionNote?: string;
  data: any[];
  columnMappings: Record<string, string>;
  styles: EditorStyles;
  annotations?: FigureAnnotation[];
}

export interface CompositeFigure {
  id: string;
  title: string;
  caption?: string;
  layoutGrid: MultiPanelLayoutGrid;
  journalPreset: string;
  gap: number;
  splitRatioRow?: number; // 0.2 - 0.8
  splitRatioCol?: number; // 0.2 - 0.8
  harmonizePalette?: boolean;
  sharedPaletteId?: string;
  panelLetterFormat: PanelLetterFormat;
  panelLetterFontSize: number;
  panelLetterFontFamily?: 'serif' | 'sans';
  legendPosition?: 'none' | 'top' | 'bottom' | 'right';
  panels: CompositePanelSlot[];
  createdAt: string;
  updatedAt: string;
}

// ----------------------------------------------------------------------------
// QuadLayout (ggalign-inspired composable multi-track layout)
// ----------------------------------------------------------------------------

export type QuadTrackPosition = 'center' | 'top' | 'bottom' | 'left' | 'right';

export interface QuadTrackConfig {
  position: QuadTrackPosition;
  size: number; // height for top/bottom, width for left/right (px)
  visible: boolean;
  templateId?: string;
  title?: string;
  showDendrogram?: boolean;
  data?: any[];
}

export interface QuadLayoutConfig {
  totalWidth: number;
  totalHeight: number;
  gap?: number;
  topTrackHeight?: number;
  bottomTrackHeight?: number;
  leftTrackWidth?: number;
  rightTrackWidth?: number;
  hasTopTrack?: boolean;
  hasBottomTrack?: boolean;
  hasLeftTrack?: boolean;
  hasRightTrack?: boolean;
}

export interface QuadLayoutBox {
  position: QuadTrackPosition;
  x: number;
  y: number;
  width: number;
  height: number;
  visible: boolean;
}


