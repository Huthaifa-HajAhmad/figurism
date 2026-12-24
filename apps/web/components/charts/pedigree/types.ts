import type { Row } from "@/lib/charts/values";

export interface PedigreeNode {
  id: string;
  /** The table row that describes this person. It is set while drawing and never saved. */
  row?: Row;
  type: "male" | "female" | "unknown" | "pregnancy" | "sab";
  sex?: string;
  affected: boolean;
  affectedLevel?: number;
  carrier: boolean;
  deceased: boolean;
  proband: boolean;
  adopted?: boolean;
  label: string;
  age: string;
  dob?: string;
  condition?: string;
  notes?: string;
  insideText?: string;
  x: number;
  y: number;
  pinned?: boolean;
  color?: string;
  color2?: string;
  colorQ1?: string;
  colorQ2?: string;
  colorQ3?: string;
  colorQ4?: string;
  genotype?: string;
  shading?: string;
  genotype2?: string;
  additionalGenotypes?: string[];
  stillbirth?: boolean;
  paternalId?: string;
  maternalId?: string;
  spouseId?: string;
  generation?: number;
}

export interface PedigreeEdge {
  id: string;
  type: "couple" | "parent-child" | "consanguinity" | "divorced" | "separated";
  sourceId: string;
  targetId: string;
  twinGroup?: string;
  twinType?: "m" | "d";
  inverted?: boolean;
}

export type CoupleEdgeType = "couple" | "consanguinity" | "divorced" | "separated";

export interface PedigreeAnnotation {
  id: string;
  nodeId: string;
  text: string;
  color: string;
  fontSize: number;
  position: "above" | "below" | "left" | "right";
  offsetX?: number;
  offsetY?: number;
  hidden?: boolean;
  bold?: boolean;
  italic?: boolean;
  uppercase?: boolean;
  x?: number;
  y?: number;
}

export interface CanvasConfig {
  nodeSize: number;
  nodeStrokeColor?: string;
  edgeColor?: string;
  edgeWidthNormal: number;
  edgeWidthSelected: number;
  edgeArcRadius?: number;
  showEdgeBridges?: boolean;
  carrierDotRadius: number;
  autoLabelFontSize?: number;
  autoLabelColor?: string;
  showRelationshipLabels?: boolean;
  showAge?: boolean;
  ageFontSize?: number;
  showGenotypes?: boolean;
  genotypeFontSize?: number;
  genotypeOffset?: number;
  /** Wide trees are shrunk to fit the page, so their labels are drawn larger by this factor. */
  labelScale?: number;
  genotypeMutantColor?: string;
  genotypeWildtypeColor?: string;
  genotypeSeparatorColor?: string;
  annFontSize?: number;
  annBold?: boolean;
  annUppercase?: boolean;
  sibshipDropHeight?: number;
  gridStyle?: "dots" | "crosses" | "lines";
  gridOpacity?: number;
}

export const DEFAULT_CANVAS_CONFIG: CanvasConfig = {
  nodeSize: 44,
  nodeStrokeColor: "#111827",
  edgeColor: "#111827",
  edgeWidthNormal: 1.75,
  edgeWidthSelected: 2.5,
  edgeArcRadius: 6,
  showEdgeBridges: true,
  carrierDotRadius: 4.5,
  autoLabelFontSize: 11,
  autoLabelColor: "#4B5563",
  showRelationshipLabels: true,
  showAge: true,
  ageFontSize: 10.5,
  showGenotypes: true,
  genotypeFontSize: 10.5,
  genotypeOffset: 3,
  genotypeMutantColor: "#EF4444",
  genotypeWildtypeColor: "#4B5563",
  genotypeSeparatorColor: "#9CA3AF",
  annFontSize: 12,
  annBold: false,
  annUppercase: false,
  sibshipDropHeight: 30,
};

export interface CanvasData {
  nodes: PedigreeNode[];
  edges: PedigreeEdge[];
  annotations?: PedigreeAnnotation[];
  settings?: {
    config?: Partial<CanvasConfig>;
  };
}

export const NODE_SIZE = 44;
export const NODE_GAP = NODE_SIZE * 2.2;
export const GEN_GRID = 120;
