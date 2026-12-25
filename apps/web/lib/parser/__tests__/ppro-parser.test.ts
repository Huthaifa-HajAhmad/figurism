import { describe, it, expect } from 'vitest';
import { isPproObject, parsePproData } from '../ppro-parser';

describe('ppro-parser', () => {
  const samplePpro = {
    format_version: '1.0',
    export_type: 'pedigree',
    pedigree: {
      title: 'BRCA1 Hereditary Breast/Ovarian Cancer Family',
      canvas_data: {
        nodes: [
          {
            id: 'I-1',
            type: 'male',
            affected: false,
            deceased: true,
            label: 'Grandfather',
            age: 78,
            genotype: 'wt',
          },
          {
            id: 'I-2',
            type: 'female',
            affected: true,
            deceased: false,
            label: 'Grandmother',
            age: 74,
            genotype: 'c.5266dupC (+/-)',
            condition: 'Breast Cancer (dx 48)',
          },
          {
            id: 'II-1',
            type: 'female',
            affected: true,
            carrier: true,
            proband: true,
            label: 'Proband',
            age: 42,
            genotype: 'c.5266dupC (+/-)',
            condition: 'Ovarian Cancer (dx 40)',
          },
        ],
        edges: [
          {
            id: 'e1',
            type: 'couple',
            sourceId: 'I-1',
            targetId: 'I-2',
          },
        ],
      },
    },
  };

  it('detects valid Pedigree PRO export object', () => {
    expect(isPproObject(samplePpro)).toBe(true);
    expect(isPproObject({ random: 'data' })).toBe(false);
    expect(isPproObject(null)).toBe(false);
  });

  it('parses .ppro JSON into nodes, edges, and tabular rows', () => {
    const parsed = parsePproData(JSON.stringify(samplePpro));
    expect(parsed.isPpro).toBe(true);
    expect(parsed.title).toBe('BRCA1 Hereditary Breast/Ovarian Cancer Family');
    expect(parsed.nodes).toHaveLength(3);
    expect(parsed.edges).toHaveLength(1);
    expect(parsed.headers).toContain('individualId');
    expect(parsed.headers).toContain('genotype');
    expect(parsed.headers).toContain('proband');
    expect(parsed.rows).toHaveLength(3);

    // Row 2 is proband female
    const probandRow = parsed.rows[2];
    expect(probandRow[0]).toBe('II-1');
  });

  it('correctly resolves parent-child and couple edges to link generations and parent IDs', () => {
    const pproWithEdges = {
      format_version: '1.0',
      export_type: 'pedigree',
      pedigree: {
        title: 'Multi-Generation Linkage',
        canvas_data: {
          nodes: [
            { id: 'n_dad', type: 'male', label: 'I-1', y: 50 },
            { id: 'n_mom', type: 'female', label: 'I-2', y: 50 },
            { id: 'n_child', type: 'male', label: 'II-1', y: 180 },
          ],
          edges: [
            { id: 'e_couple', type: 'couple', sourceId: 'n_dad', targetId: 'n_mom' },
            { id: 'e_pc_dad', type: 'parent-child', sourceId: 'n_dad', targetId: 'n_child' },
            { id: 'e_pc_mom', type: 'parent-child', sourceId: 'n_mom', targetId: 'n_child' },
          ],
        },
      },
    };

    const parsed = parsePproData(pproWithEdges);
    expect(parsed.isPpro).toBe(true);
    const child = parsed.nodes.find((n) => n.id === 'n_child');
    expect(child).toBeDefined();
    expect(child?.paternalId).toBe('n_dad');
    expect(child?.maternalId).toBe('n_mom');
    expect(child?.generation).toBe(2);
  });

  it('preserves full raw canvasData with insideText, consanguinity edges, and annotations', () => {
    const pproWithRichFeatures = {
      format_version: '1.0',
      export_type: 'pedigree',
      pedigree: {
        title: 'Consanguineous Pedigree with Sibling Counts',
        canvas_data: {
          nodes: [
            { id: 'I-1', type: 'male', insideText: '3', x: 100, y: 50 },
            { id: 'I-2', type: 'female', insideText: '2', x: 250, y: 50 },
            { id: 'II-1', type: 'male', affected: true, x: 175, y: 180 },
          ],
          edges: [
            { id: 'e_consang', type: 'consanguinity', sourceId: 'I-1', targetId: 'I-2' },
            { id: 'e_pc', type: 'parent-child', sourceId: 'I-1', targetId: 'II-1' },
          ],
          annotations: [
            { id: 'a1', nodeId: 'II-1', text: 'Confirmed Hom', color: '#1F2937', fontSize: 12, position: 'below' },
          ],
        },
      },
    };

    const parsed = parsePproData(pproWithRichFeatures);
    expect(parsed.canvasData).toBeDefined();
    expect(parsed.canvasData?.nodes).toHaveLength(3);
    expect(parsed.canvasData?.nodes[0].insideText).toBe('3');
    expect(parsed.canvasData?.nodes[1].insideText).toBe('2');
    expect(parsed.canvasData?.edges[0].type).toBe('consanguinity');
    expect(parsed.canvasData?.annotations).toHaveLength(1);
    expect(parsed.canvasData?.annotations?.[0].text).toBe('Confirmed Hom');
  });

  it('keeps only what the figure draws, so notes, names and full birth dates are not saved with it', () => {
    const person = { id: 'I-1', type: 'male', x: 1, y: 1, name: 'Jane Doe', dob: '12/03/1980', notes: 'Call 555-123-4567' };
    const { canvasData } = parsePproData({
      export_type: 'pedigree',
      canvas_data: { nodes: [person], edges: [], settings: { owner: 'jane@x.org', config: { nodeSize: 40 } } },
    });
    expect(canvasData?.nodes[0].dob).toBe('1980');
    expect(canvasData?.settings).toEqual({ config: { nodeSize: 40 } });
    expect(JSON.stringify(canvasData)).not.toMatch(/Jane|555|jane@|12\/03/);
  });

  it('calculates positions when the file has none, so people do not overlap', () => {
    const nodes = ['dad', 'mum', 'kid'].map((id) => ({ id, type: id === 'dad' ? 'male' : 'female' }));
    const edges = [
      { id: 'e1', type: 'parent-child', sourceId: 'dad', targetId: 'kid' },
      { id: 'e2', type: 'parent-child', sourceId: 'mum', targetId: 'kid' },
    ];
    const { canvasData } = parsePproData({ export_type: 'pedigree', canvas_data: { nodes, edges } });
    const positions = new Set(canvasData!.nodes.map((node) => `${node.x},${node.y}`));
    expect(positions.size).toBe(3);
  });

  it('calculates positions when all people have the same one, and leaves out empty entries', () => {
    const nodes = [{ id: 'dad', type: 'male', x: 0, y: 0 }, null, { id: 'kid', type: 'female', x: 0, y: 0 }];
    const { canvasData, rows } = parsePproData({ export_type: 'pedigree', canvas_data: { nodes, edges: [null] } });
    expect(rows).toHaveLength(2);
    expect(new Set(canvasData!.nodes.map((node) => `${node.x},${node.y}`)).size).toBe(2);
  });

  it('reads "false" and "no" as no', () => {
    const person = { id: 'I-1', type: 'male', x: 1, y: 1, affected: 'false', deceased: 'no', carrier: '0', proband: true };
    const { headers, rows, canvasData } = parsePproData({ export_type: 'pedigree', canvas_data: { nodes: [person], edges: [] } });
    const value = (name: string) => rows[0][headers.indexOf(name)];
    expect(['affected', 'deceased', 'carrier', 'proband'].map(value)).toEqual([false, false, false, true]);
    expect(canvasData!.nodes[0]).toMatchObject({ affected: false, deceased: false, carrier: false, proband: true });
  });

  it('keeps only the settings that the figure knows', () => {
    const settings = { config: { nodeSize: 40, secretNote: 'Jane Doe' } };
    const { canvasData } = parsePproData({ export_type: 'pedigree', canvas_data: { nodes: [{ id: 'a', x: 1, y: 1 }], edges: [], settings } });
    expect(canvasData!.settings).toEqual({ config: { nodeSize: 40 } });
  });

  it('does not mistake another JSON file for a pedigree', () => {
    expect(parsePproData({ format_version: '1.0', samples: [] }).isPpro).toBe(false);
  });
});

it('reads a file of another program with a birth year as a number and an empty annotation', () => {
  const node = { id: 'I-1', sex: 'male', x: 1, y: 1, dob: 1980, affected: 'affected ' };
  const { canvasData, rows, headers } = parsePproData(JSON.stringify({ canvas_data: { nodes: [node], edges: [], annotations: [null] } }));
  expect(canvasData).toMatchObject({ nodes: [{ dob: '1980' }], annotations: [] });
  expect(rows[0][headers.indexOf('affected')]).toBe(true);
});
