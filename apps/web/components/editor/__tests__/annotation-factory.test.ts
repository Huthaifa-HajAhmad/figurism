import { describe, expect, it } from 'vitest';
import { createBracket, createOutlierPins, createPin, createTextLabel, describeAnnotation, uniqueLabels } from '../annotation-factory';

describe('uniqueLabels', () => {
  it('lists every label once and skips empty cells', () => {
    const data = [{ group: 'WT' }, { group: '' }, { group: 'KO' }, { group: null }, { group: 'WT' }];
    expect(uniqueLabels(data, 'group')).toEqual(['WT', 'KO']);
  });
});

describe('createOutlierPins', () => {
  const data = [
    { gene: 'GAPDH', pvalue: 0.9 },
    { gene: 'TP53', pvalue: 1e-9 },
    { gene: 'EMPTY', pvalue: '' },
    { gene: 'MDM2', pvalue: 1e-7 },
    { gene: 'MYC', pvalue: 0.01 },
  ];
  const pins = createOutlierPins(data, 'pvalue', 'gene');

  it('pins the three smallest p-values', () => {
    expect(pins.map(describeAnnotation)).toEqual(['TP53', 'MDM2', 'MYC']);
  });

  it('gives every pin its own id and position', () => {
    expect(new Set(pins.map((pin) => pin.id)).size).toBe(3);
    expect(pins.map((pin) => pin.type === 'callout' && [pin.dx, pin.dy])).toEqual([[40, -30], [-40, -42], [40, -54]]);
  });
});

describe('createOutlierPins with missing labels', () => {
  it('pins the strongest rows that have a name, because a pin without a name says nothing', () => {
    const data = [
      { gene: null, pvalue: 1e-12 }, { gene: ' ', pvalue: 1e-11 }, { pvalue: 1e-10 },
      { gene: 'TP53', pvalue: 1e-9 }, { gene: 'MDM2', pvalue: 1e-7 },
    ];
    expect(createOutlierPins(data, 'pvalue', 'gene').map(describeAnnotation)).toEqual(['TP53', 'MDM2']);
  });
});

describe('annotations from user input', () => {
  it('drop spaces around the text', () => {
    expect(createBracket({ group1: 'WT', group2: 'KO', label: ' ** ', elevation: 30 })).toMatchObject({ label: '**', yElevation: 30 });
    expect(createTextLabel({ text: ' Treated ', xPercent: 5, yPercent: 95 })).toMatchObject({ text: 'Treated', xPercent: 5, yPercent: 95 });
  });

  it('have a readable description', () => {
    expect(describeAnnotation(createBracket({ group1: 'WT', group2: 'KO', label: 'ns', elevation: 30 }))).toBe('WT vs KO (ns, typed by hand)');
    expect(describeAnnotation(createBracket({ group1: 'WT', group2: 'KO', label: 'ns', elevation: 30 }, true))).toBe('WT vs KO (calculated)');
    expect(describeAnnotation(createPin('TP53'))).toBe('TP53');
    expect(describeAnnotation({ id: 'r', type: 'region', label: 'Exon 1' })).toBe('Region');
  });
});
