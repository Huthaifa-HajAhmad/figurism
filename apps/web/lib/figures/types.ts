import type { CanvasData } from '@/components/charts/pedigree/types';
import type { ClusterDistance, ClusterLinkage } from '@/lib/charts/clustering';
import type { PCorrection } from '@/lib/charts/group-tests';
import type { ErrorKind } from '@/lib/charts/statistics';

/** "No effect" is 1 for a ratio (odds, hazard, risk) and 0 for a difference (such as beta). */
export type EffectKind = 'ratio' | 'difference';

/** A ratio of 2 and a log2 value of 1 both mean "doubled". */
export type FoldChangeKind = 'ratio' | 'log2' | 'log10' | 'ln';

/** The tests that can calculate the brackets of a figure. The app never chooses one itself. */
export type GroupTest = 'welch' | 'mann-whitney' | 'anova' | 'paired-t' | 'wilcoxon';

export interface EditorStyles {
  // Global & Typography
  fontSize?: number;
  fontFamily?: string;
  paletteId?: string;
  colors?: string[];
  /**
   * The colour of each group name. A composed figure sets it when all panels share one legend.
   * The charts then leave out their own legend.
   */
  groupColors?: Record<string, string>;

  /** The colours that the user gave to single groups. They come before the palette. */
  ownColors?: Record<string, string>;
  /** The order of the names, for each role ("slot") of the chart that holds names. */
  nameOrder?: Record<string, string[]>;

  /** A note about the whole table, for example that the file was cut. ChartRenderer sets it for every chart. */
  dataNote?: string;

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

  // The ends and the scale of the number axes. Without a choice, they follow the data and the scale is linear.
  xMin?: number;
  xMax?: number;
  xScale?: 'log' | 'linear';
  yMin?: number;
  yMax?: number;
  yScale?: 'log' | 'linear';

  // Geometry & Pedigree
  pointRadius?: number; // 2 to 12
  pointOpacity?: number; // 0.1 to 1.0
  barRadius?: number; // 0 to 8
  /** The error bars of a bar chart. Without a choice, none are drawn. */
  errorBars?: ErrorKind;
  /** What the values of a forest plot are. Without a choice, the chart decides from the values and says so. */
  effectKind?: EffectKind;
  /** What the fold changes of a volcano plot are. Without a choice, the chart decides from the column and says so. */
  foldChangeKind?: FoldChangeKind;

  /** The statistical test of the user. Without a choice, nothing is calculated. */
  groupTest?: GroupTest;
  /** The column with the subjects, such as patients. A paired test connects their values with it. */
  testSubject?: string;
  /** How the p-values of several brackets are corrected. Without a choice, with the method of Holm. */
  pCorrection?: PCorrection;
  /** One point for every value on a bar, box or violin chart. */
  showPoints?: boolean;

  /** The name of every sample beside its point in a PCA or UMAP plot. */
  showNames?: boolean;
  /** How many pathways an enrichment plot shows at most. */
  maxPathways?: number;
  /** How many genes an oncoprint shows at most. */
  maxGenes?: number;
  /** How many combinations of lists an UpSet plot shows at most. */
  maxOverlaps?: number;

  // Lollipop
  /** The number of amino acids. Without it, the table can give the length. */
  proteinLength?: number;
  /** The domains that the user typed, one in each line, such as "DNA binding 102-292". */
  proteinDomains?: string;

  // Survival curves
  /** The table with the numbers at risk. It is shown unless the user switches it off. */
  showRiskTable?: boolean;
  showLogRank?: boolean;
  /** The 95% confidence interval of each curve, as a light area. */
  showConfidenceBand?: boolean;
  showMedianSurvival?: boolean;

  // ROC curves
  /** True when patients with the event have lower scores than the others. */
  lowerScoreIsEvent?: boolean;

  // Heatmap
  clusterRows?: boolean;
  clusterColumns?: boolean;
  clusterDistance?: ClusterDistance;
  clusterLinkage?: ClusterLinkage;
  /** The value in the middle of a two-sided colour scale, for example 0 for log2 fold changes. */
  colorMidpoint?: number;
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
  /**
   * Where the user moved the names that the chart writes itself, such as gene names. In pixels, from the point
   * to the middle of the name.
   */
  nameOffsets?: Record<string, [x: number, y: number]>;

  // Margins
  marginTop?: number;
  marginRight?: number;
  marginBottom?: number;
  marginLeft?: number;

  // Legend
  showLegend?: boolean;
  legendPosition?: 'right' | 'bottom' | 'top';

  /** Suggested settings that the user answered. They do not come back. */
  dismissedSuggestions?: string[];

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
  /** True when the app writes the p-value of the chosen test. Otherwise the user typed the label. */
  isCalculated?: boolean;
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
  /** Positions and relations of a family tree (.ppro file). The table alone does not hold them. */
  canvasData?: CanvasData;
  summaryStats?: Record<string, unknown>;
  /** True when the scan found no personal data, or when the user decided what happens with it. */
  isPersonalDataReviewed?: boolean;
  /** True when the figure shows the example data of its chart type, and not a table of the user. */
  isExample?: boolean;
  /** True when the file has more rows than this table. */
  isCut?: boolean;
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
  | '1x1'
  | '1x2' 
  | '2x1' 
  | '2x2' 
  | '1_top_2_bottom' 
  | '2_top_1_bottom' 
  | '2x3'
  | '3x1'
  | '1x3'
  | '3x2'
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
  /** True for example data, which nobody measured. */
  isExample?: boolean;
  captionNote?: string;
  data: any[];
  /** Positions and relations of a saved family tree. */
  canvasData?: CanvasData;
  /** True when the file has more rows than "data". */
  isCut?: boolean;
  columnMappings: Record<string, string>;
  styles: EditorStyles;
  annotations?: FigureAnnotation[];
}
