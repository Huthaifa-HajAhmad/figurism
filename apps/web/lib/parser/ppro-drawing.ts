import { DEFAULT_CANVAS_CONFIG } from '@/components/charts/pedigree/types';
import type { CanvasConfig, CanvasData, PedigreeAnnotation, PedigreeEdge, PedigreeNode } from '@/components/charts/pedigree/types';

/**
 * The parts of a family tree file that a figure draws. Files can also hold notes, names and addresses.
 * Those would be saved with every figure although nobody sees them there, so everything else is left out.
 */
const NODE_FIELDS: (keyof PedigreeNode)[] = [
  'id', 'type', 'sex', 'affected', 'affectedLevel', 'carrier', 'deceased', 'proband', 'adopted', 'label', 'age',
  'condition', 'insideText', 'x', 'y', 'pinned', 'color', 'color2', 'colorQ1', 'colorQ2', 'colorQ3', 'colorQ4',
  'genotype', 'shading', 'genotype2', 'additionalGenotypes', 'stillbirth', 'paternalId', 'maternalId', 'spouseId', 'generation',
];
const EDGE_FIELDS: (keyof PedigreeEdge)[] = ['id', 'type', 'sourceId', 'targetId', 'twinGroup', 'twinType', 'inverted'];
const ANNOTATION_FIELDS: (keyof PedigreeAnnotation)[] = [
  'id', 'nodeId', 'text', 'color', 'fontSize', 'position', 'offsetX', 'offsetY', 'hidden', 'bold', 'italic', 'uppercase', 'x', 'y',
];

const CONFIG_FIELDS = Object.keys(DEFAULT_CANVAS_CONFIG) as (keyof CanvasConfig)[];

function pick<T extends object>(source: T, fields: (keyof T)[]): T {
  return Object.fromEntries(fields.filter((field) => field in source).map((field) => [field, source[field]])) as T;
}

/** The figure shows only the year of birth, for example "b.1980". */
const keepBirthYear = (dob: string | number) => ({ dob: String(dob).match(/(?:18|19|20)\d\d/)?.[0] });

export function keepDrawnParts({ nodes, edges, annotations = [], settings }: CanvasData): CanvasData {
  return {
    nodes: nodes.map((node) => ({ ...pick(node, NODE_FIELDS), ...(node.dob && keepBirthYear(node.dob)) })),
    edges: edges.map((edge) => pick(edge, EDGE_FIELDS)),
    annotations: annotations.map((annotation) => pick(annotation, ANNOTATION_FIELDS)),
    settings: settings?.config ? { config: pick(settings.config, CONFIG_FIELDS) } : {},
  };
}
