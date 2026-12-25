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
