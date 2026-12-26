import { describe, expect, it } from 'vitest';
import type { FigureAnnotation } from '@/lib/figures/types';
import { findReplacedValues, removeFromFigure, removeNames, replaceInAnnotations, replaceInStyles } from '../replaced-values';

const pin = (featureId: string): FigureAnnotation => ({ id: 'p', type: 'callout', featureId, customLabel: featureId, dx: 1, dy: 1 });
const bracket = (group1: string, group2: string): FigureAnnotation => ({ id: 'b', type: 'bracket', group1, group2, yElevation: 1, label: 'ns' });
const text = (words: string): FigureAnnotation => ({ id: 't', type: 'text', text: words, xPercent: 1, yPercent: 1 });

describe('annotations after personal data was removed from the table', () => {
  const names = findReplacedValues([['Jane Doe', 1], ['Ann', 2]], [['SUBJECT_001', 1], ['SUBJECT_002', 2]]);

  it('point to the new name of the same person', () => {
    expect(replaceInAnnotations([pin('Jane Doe'), bracket('Jane Doe (Drug)', 'Ann')], names)).toEqual([
      pin('SUBJECT_001'), bracket('SUBJECT_001 (Drug)', 'SUBJECT_002'),
    ]);
  });

  it('do not keep a name inside a longer text, and other words stay as they are', () => {
    expect(replaceInAnnotations([text('Annual visit of Jane Doe')], names)).toEqual([text('Annual visit of SUBJECT_001')]);
  });

  it('disappear when the value was emptied, or when several values became the same one', () => {
    const emptied = findReplacedValues([['jane@x.org']], [['']]);
    expect(replaceInAnnotations([pin('jane@x.org'), pin('TP53')], emptied)).toEqual([pin('TP53')]);
    // A pin on "1980" could point to the wrong person.
    const years = findReplacedValues([['1980-01-01'], ['1980-05-05']], [[1980], [1980]]);
    expect(replaceInAnnotations([pin('1980-05-05')], years)).toEqual([]);
  });

  it('stay when their value is also in a column that was not changed', () => {
    const notes = findReplacedValues([['Control', 'Control'], ['Drug', 'see letter']], [['Control', ''], ['Drug', '']]);
    expect(replaceInAnnotations([bracket('Control', 'Drug')], notes)).toEqual([bracket('Control', 'Drug')]);
  });
});

it('the places of names do not keep a name that was removed from the table', () => {
  const names = findReplacedValues([['Jane Doe', 1], ['TP53', 2]], [['SUBJECT_001', 1], ['TP53', 2]]);
  expect(removeNames({ 'Jane Doe': [1, 2], TP53: [3, 4] }, names)).toEqual({ TP53: [3, 4] });
});

it('group names in the order and the colours of a figure change too', () => {
  const names = findReplacedValues([['Jane Doe'], ['Ann'], ['x@y.org']], [['SUBJECT_001'], ['SUBJECT_002'], ['']]);
  const styles = { lineWidth: 2, nameOrder: { x: ['Ann', 'Jane Doe', 'x@y.org', 'Control'] }, ownColors: { 'Jane Doe': '#111111', 'x@y.org': '#222222' } };
  expect(replaceInStyles(styles, names)).toEqual({
    lineWidth: 2, nameOrder: { x: ['SUBJECT_002', 'SUBJECT_001', 'Control'] }, ownColors: { SUBJECT_001: '#111111' },
  });
  expect(replaceInStyles({ lineWidth: 2 }, names)).toEqual({ lineWidth: 2 });
});

it('finds a full name also in other letters, and a date also without its time', () => {
  const names = findReplacedValues([['Jane Doe'], ['Max']], [['SUBJECT_001'], ['SUBJECT_002']]);
  expect(replaceInAnnotations([text('jane doe visited, max dose')], names)).toEqual([text('SUBJECT_001 visited, max dose')]);
  const dates = findReplacedValues([[new Date('1980-05-12T00:00:00Z')]], [['']]);
  expect(replaceInAnnotations([text('born 1980-05-12')], dates)).toEqual([]);
});

it('removes the values from the titles and the chosen columns of a figure', () => {
  const names = findReplacedValues([['Jane Doe'], ['x@y.org']], [['SUBJECT_001'], ['']]);
  const figure = {
    title: 'Family of Jane Doe', annotations: [], columnMappings: { y: 'Jane Doe', x: 'age' },
    styles: { title: 'Jane Doe', subtitle: 'by x@y.org', xAxisTitle: 'Age', nameOffsets: {} },
  };
  expect(removeFromFigure(figure, names)).toEqual({
    title: 'Family of SUBJECT_001', annotations: [], columnMappings: { y: 'SUBJECT_001', x: 'age' },
    styles: { title: 'SUBJECT_001', subtitle: '', xAxisTitle: 'Age', nameOffsets: {} },
  });
});

it('replaces a full name before a first name that is a part of it', () => {
  const replaced = new Map([['Jane', 'SUBJECT_001'], ['Jane Doe', 'SUBJECT_002']]);
  expect(replaceInAnnotations([text('Jane Doe and Jane')], replaced)).toEqual([text('SUBJECT_002 and SUBJECT_001')]);
});

it('follows the column of the subjects, which a paired test uses', () => {
  const figure = { title: '', annotations: [], columnMappings: {}, styles: { testSubject: 'Jane Doe' } };
  expect(removeFromFigure(figure, new Map([['Jane Doe', 'SUBJECT_001']])).styles.testSubject).toBe('SUBJECT_001');
  expect(removeFromFigure(figure, new Map([['Jane Doe', null]])).styles.testSubject).toBeUndefined();
  expect(removeFromFigure({ ...figure, styles: { testSubject: 'mouse' } }, new Map([['Jane Doe', null]])).styles.testSubject).toBe('mouse');
});

it('cleans the answered suggestions, which hold the name of a column', () => {
  const figure = { title: '', annotations: [], columnMappings: {}, styles: { dismissedSuggestions: ['order-x:Jane Doe', 'log-y:Ann', 'log-y:dose'] } };
  const replaced = new Map([['Jane Doe', 'SUBJECT_001'], ['Ann', null]]);
  expect(removeFromFigure(figure, replaced).styles.dismissedSuggestions).toEqual(['order-x:SUBJECT_001', 'log-y:dose']);
});

it('finds a removed column name also when the file has spaces around it', () => {
  const replaced = findReplacedValues([['Gene', ' Jane Doe ', ' ann@x.org ']], [['Gene', 'SUBJECT_001', 'SUBJECT_002']]);
  const styles = { testSubject: ' ann@x.org ', dismissedSuggestions: ['log-y: Jane Doe '] };
  const figure = removeFromFigure({ title: '', annotations: [], columnMappings: { x: 'Gene', y: ' Jane Doe ' }, styles }, replaced);
  expect(figure.columnMappings).toEqual({ x: 'Gene', y: 'SUBJECT_001' });
  expect(figure.styles).toMatchObject({ testSubject: 'SUBJECT_002', dismissedSuggestions: ['log-y:SUBJECT_001'] });
});
