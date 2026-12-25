import { computeAutoLayout } from '@/components/charts/pedigree/auto-layout';
import { readSex, readYesNo } from '@/components/charts/pedigree/clinical-values';
import type { CanvasData, PedigreeNode, PedigreeEdge, PedigreeAnnotation } from '@/components/charts/pedigree/types';
import { keepDrawnParts } from './ppro-drawing';

export type PproNode = PedigreeNode;
export type PproEdge = PedigreeEdge;

export interface PproCanvasData {
  nodes: PproNode[];
  edges: PproEdge[];
  annotations?: PedigreeAnnotation[];
  settings?: any;
}

export interface PproExportData {
  format_version?: string;
  export_type?: string;
  pedigree?: {
    title?: string;
    canvas_data?: PproCanvasData;
    notes?: string;
  };
  canvas_data?: PproCanvasData;
}

export interface ParsedPproResult {
  isPpro: boolean;
  title: string;
  nodes: PproNode[];
  edges: PproEdge[];
  headers: string[];
  rows: unknown[][];
  canvasData?: CanvasData;
}

/**
 * Checks if a parsed JSON object matches the Pedigree PRO (.ppro) schema
 */
export function isPproObject(obj: unknown): boolean {
  if (!obj || typeof obj !== 'object') return false;
  const p = obj as PproExportData;

  if (p.export_type === 'pedigree') {
    return true;
  }

  if (p.pedigree?.canvas_data?.nodes || p.canvas_data?.nodes) {
    return true;
  }

  return false;
}

/** The entries of a list. Files made by hand can hold empty entries, or no list at all. */
const listOf = <Entry extends object>(list: unknown): Entry[] =>
  Array.isArray(list) ? list.filter((entry) => typeof entry === 'object' && entry !== null) : [];

const FLAGS = ['affected', 'carrier', 'deceased', 'proband'] as const;

/** Some programs write "false" or "no" as a text, or the name of the flag for yes. */
function readFlags(node: PproNode): PproNode {
  const flags = FLAGS.map((flag) => [flag, readYesNo(node[flag]) || String(node[flag] ?? '').trim().toLowerCase() === flag]);
  return { ...node, ...Object.fromEntries(flags) };
}

/**
 * Parses a .ppro JSON string or object into normalized tabular rows and node/edge graphs
 * with resolved parentage (paternalId, maternalId), couple relations, and generation tiers.
 */
export function parsePproData(input: string | unknown): ParsedPproResult {
  let data: PproExportData;
  if (typeof input === 'string') {
    try {
      data = JSON.parse(input);
    } catch {
      return {
        isPpro: false,
        title: 'Untitled Pedigree',
        nodes: [],
        edges: [],
        headers: [],
        rows: [],
      };
    }
  } else {
    data = input as PproExportData;
  }

  if (!isPproObject(data)) {
    return {
      isPpro: false,
      title: 'Untitled Pedigree',
      nodes: [],
      edges: [],
      headers: [],
      rows: [],
    };
  }

  const canvasData = data.pedigree?.canvas_data || data.canvas_data || { nodes: [], edges: [] };
  const rawNodes = listOf<PproNode>(canvasData.nodes).map(readFlags);
  const edges = listOf<PproEdge>(canvasData.edges);
  const title = data.pedigree?.title || 'Pedigree PRO Family';

  // Build node lookup map
  const nodeMap = new Map<string, PproNode>();
  rawNodes.forEach((node) => {
    nodeMap.set(node.id, node);
  });

  // Resolve parent-child and couple edges
  edges.forEach((edge) => {
    if (!edge.sourceId || !edge.targetId) return;
    const src = nodeMap.get(edge.sourceId);
    const tgt = nodeMap.get(edge.targetId);

    const edgeType = String(edge.type || '').toLowerCase();

    if (edgeType === 'couple' || edgeType === 'consanguinity' || edgeType === 'partnership' || edgeType === 'divorced' || edgeType === 'separated') {
      if (src && tgt) {
        src.spouseId = tgt.id;
        tgt.spouseId = src.id;
      }
    } else if (edgeType === 'parent-child' || edgeType.includes('child') || edgeType.includes('parent')) {
      if (src && tgt) {
        // Determine which is parent vs child based on y-coordinate or sex
        let parent = src;
        let child = tgt;

        if (typeof src.y === 'number' && typeof tgt.y === 'number' && src.y > tgt.y) {
          parent = tgt;
          child = src;
        }

        const parentSex = String(parent.sex || parent.type || '').toLowerCase();
        if (parentSex.includes('female') || parentSex === 'f' || parentSex === '2') {
          child.maternalId = parent.id;
        } else if (parentSex.includes('male') || parentSex === 'm' || parentSex === '1') {
          child.paternalId = parent.id;
        } else {
          if (!child.paternalId) child.paternalId = parent.id;
          else if (!child.maternalId) child.maternalId = parent.id;
        }
      }
    }
  });

  // Calculate Generation Tiers
  // 1. If Y coordinates are clustered, discretize them into generations
  const yCoords = Array.from(nodeMap.values())
    .map((n) => n.y)
    .filter((y): y is number => typeof y === 'number' && !isNaN(y));

  const uniqueYs = Array.from(new Set(yCoords.map((y) => Math.round(y / 60) * 60))).sort((a, b) => a - b);

  if (uniqueYs.length >= 2) {
    nodeMap.forEach((node) => {
      if (typeof node.y === 'number') {
        const roundedY = Math.round(node.y / 60) * 60;
        const genIdx = uniqueYs.indexOf(roundedY);
        node.generation = genIdx >= 0 ? genIdx + 1 : 1;
      }
    });
  } else {
    // Top-down genealogical traversal
    function computeGen(n: PproNode, visited = new Set<string>()): number {
      if (visited.has(n.id)) return 1;
      visited.add(n.id);
      const pat = n.paternalId ? nodeMap.get(n.paternalId) : null;
      const mat = n.maternalId ? nodeMap.get(n.maternalId) : null;
      if (!pat && !mat) return 1;
      const patGen = pat ? computeGen(pat, visited) : 0;
      const matGen = mat ? computeGen(mat, visited) : 0;
      return Math.max(patGen, matGen) + 1;
    }

    nodeMap.forEach((node) => {
      node.generation = computeGen(node);
    });
  }

  // Format clean clinical display labels (e.g. I-1, II-2) if node label is raw UUID
  const genCounts = new Map<number, number>();
  const nodes = Array.from(nodeMap.values());

  // Sort nodes by generation, then X coordinate if available
  nodes.sort((a, b) => {
    const genDiff = (a.generation || 1) - (b.generation || 1);
    if (genDiff !== 0) return genDiff;
    return (a.x || 0) - (b.x || 0);
  });

  const romanNumerals = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];

  nodes.forEach((node) => {
    const gen = node.generation || 1;
    const currentCount = (genCounts.get(gen) || 0) + 1;
    genCounts.set(gen, currentCount);

    const defaultClinicalLabel = `${romanNumerals[gen - 1] || `G${gen}`}-${currentCount}`;

    // If label is missing or is an internal UUID (e.g. starts with "n178" or contains hyphens and > 12 chars), use clinical label
    const isRawUuid = !node.label || (node.label.length > 12 && /^[n]?[0-9a-f-]+$/i.test(node.label));
    if (isRawUuid) {
      node.label = defaultClinicalLabel;
    }
  });

  // Standard tabular headers for compatibility with all Figurism components
  const headers = [
    'individualId',
    'label',
    'paternalId',
    'maternalId',
    'sex',
    'affected',
    'carrier',
    'deceased',
    'proband',
    'genotype',
    'age',
    'condition',
    'generation',
    'x',
    'y',
  ];

  // Convert nodes to tabular rows
  const rows: unknown[][] = nodes.map((node) => {
    const genotype = [node.genotype, node.genotype2, ...(node.additionalGenotypes || [])]
      .filter(Boolean)
      .join(' / ');

    return [
      node.id,
      node.label || node.id,
      node.paternalId || '',
      node.maternalId || '',
      readSex(node.sex || node.type),
      node.affected,
      node.carrier,
      node.deceased,
      node.proband,
      genotype || '',
      node.age !== undefined ? String(node.age) : '',
      node.condition || '',
      node.generation || 1,
      node.x ?? 0,
      node.y ?? 0,
    ];
  });

  const drawableNodes: PedigreeNode[] = nodes.map((n) => ({
    ...n,
    type: n.type || readSex(n.sex),
    age: String(n.age ?? ''),
    x: n.x ?? 0,
    y: n.y ?? 0,
  }));
  const drawableEdges: PedigreeEdge[] = edges.map((e) => ({ ...e, type: e.type || 'couple' }));

  // A file made by hand or by another tool may have no positions. Those people would all be
  // drawn on top of each other, so the layout is calculated from the family relations.
  const areApart = nodes.length < 2 || new Set(nodes.map(({ x, y }) => `${x},${y}`)).size > 1;
  const hasPositions = areApart && nodes.every((n) => Number.isFinite(n.x) && Number.isFinite(n.y));
  const layout = hasPositions
    ? { nodes: drawableNodes, edges: drawableEdges }
    : computeAutoLayout(drawableNodes, drawableEdges);

  const fullCanvasData = keepDrawnParts({
    ...layout,
    annotations: listOf(canvasData.annotations),
    settings: canvasData.settings || {},
  });

  return {
    isPpro: true,
    title,
    nodes,
    edges,
    headers,
    rows,
    canvasData: fullCanvasData,
  };
}
