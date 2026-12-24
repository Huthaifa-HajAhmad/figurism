import { describe, expect, it } from 'vitest';
import type { CanvasData } from '@/components/charts/pedigree/types';
import { scanDrawing } from '../drawing';

const drawingWith = (...texts: string[]) =>
  ({ nodes: [], edges: [], annotations: texts.map((text, i) => ({ id: String(i), nodeId: 'I-1', text })) }) as unknown as CanvasData;

describe('scanDrawing', () => {
  it.each([
    ['born 12.03.1980', 'DATE'],
    ['Mother: Sara Ahmad', 'NAME'],
    ['Smith, John', 'NAME'],
    ['JOHN SMITH', 'NAME'],
    ["Father: Mary O'Brien", 'NAME'],
    ['seen by McDonald, Ann', 'NAME'],
    ['Mrs. Smith', 'NAME'],
    ['Jean-Pierre', 'NAME'],
    ['Dr. Maria Lopez, 0599123456', 'PHONE'],
    ['mail to jane@x.org please', 'EMAIL'],
    ['MRN 12345678', 'MEDICAL_RECORD_NUMBER'],
  ])('finds personal data inside "%s"', (text, type) => {
    expect(scanDrawing(drawingWith('dx 48', text))).toMatchObject([{ piiType: type, sampleMatches: [text] }]);
  });

  it('does not ask about usual labels of a family tree', () => {
    expect(scanDrawing(drawingWith('dx 48', 'c.5266dupC (+/-)', 'NM_007294.4', 'rs80357906', 'chr17:43094464', 'BRCA1 het', 'd. 78 y'))).toEqual([]);
  });
});
