import React from 'react';
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import type { EditorStyles } from '@/lib/figures/types';
import { VolcanoPlot } from '../renderers/VolcanoPlot';

afterEach(cleanup);

function draw(column: string, changes: unknown[], styles: EditorStyles = {}) {
  const data = changes.map((change) => ({ [column]: change, p: 0.001 }));
  const { container } = render(<VolcanoPlot data={data} config={{ mappings: { x: column, y: 'p' } }} styles={styles} width={600} height={400} />);
  const circles = [...container.querySelectorAll('circle')];
  return {
    places: circles.map((circle) => Number(circle.getAttribute('cx'))),
    fills: circles.map((circle) => circle.getAttribute('fill')),
    notes: [...container.querySelectorAll<SVGElement>('.note')].map((note) => note.dataset.text),
    message: container.querySelector('.message')?.textContent,
    text: container.textContent,
  };
}

describe('fold changes in a volcano plot', () => {
  it('that are ratios are converted to log2, and the figure says so', () => {
    const ratios = draw('fold_change', [0.5, 1, 2, 8]);
    const logs = draw('log2fc', [-1, 0, 1, 3]);
    ratios.places.forEach((place, i) => expect(place).toBeCloseTo(logs.places[i]));
    expect(ratios.fills).toEqual(logs.fills);
    // A halving is a decrease, and a doubling an increase.
    expect(ratios.fills[0]).not.toBe(ratios.fills[2]);
    expect(ratios.notes).toEqual(['"fold_change" is read as ratios and shown as log2']);
    expect(ratios.text).toContain('log2(Fold Change)');
  });

  it.each(['log2FoldChange', 'logFC', 'avg_log2FC', 'lfc', 'log2fc', 'logfoldchanges', 'L2FC', 'avg_L2FC', 'avgL2FC', 'L2FoldChange'])('need no note when the name says that they are logarithms: %s', (name) => {
    const { places, notes } = draw(name, [1, 2, 3]);
    expect(places[1] - places[0]).toBeCloseTo(places[2] - places[1]);
    expect(notes).toEqual([]);
  });

  it.each(['FoldChange', 'FC', 'foldchange', 'biological_fold_change', 'homology_ratio'])('are ratios when the name says so: %s', (name) => {
    expect(draw(name, [0.5, 1, 2]).notes).toEqual([`"${name}" is read as ratios and shown as log2`]);
  });

  it.each(['concentration', 'duration', 'migration'])('are no ratios because of a longer word: %s', (name) => {
    expect(draw(name, [1, 2, 4]).notes).toEqual([`"${name}" is read as log2 values`]);
  });

  it.each([
    ['log10FC', Math.log10, 'log10 values'], ['log_10_fold_change', Math.log10, 'log10 values'],
    ['lnFC', Math.log, 'natural logarithms'], ['ln_ratio', Math.log, 'natural logarithms'],
    ['log_e_fc', Math.log, 'natural logarithms'], ['logEFoldChange', Math.log, 'natural logarithms'],
  ] as const)('with another base are converted to log2: %s', (name, log, kind) => {
    const ratios = [0.1, 0.5, 2, 8];
    const { places, fills, notes } = draw(name, ratios.map(log));
    const log2 = draw('log2fc', ratios.map(Math.log2));
    places.forEach((place, i) => expect(place).toBeCloseTo(log2.places[i]));
    expect(fills).toEqual(log2.fills);
    expect(notes).toEqual([`"${name}" is read as ${kind} and shown as log2`]);
  });

  it('are log2 values in a column with another base when the user says so', () => {
    expect(draw('log10FC', [-1, 1], { foldChangeKind: 'log2' })).toEqual(draw('log2fc', [-1, 1], { foldChangeKind: 'log2' }));
    expect(draw('logFC', [-1, 1], { foldChangeKind: 'ln' }).notes).toEqual(['"logFC" is read as natural logarithms and shown as log2']);
  });

  it('need no note when negative values show that they are no ratios', () => {
    expect(draw('change', [-1, 2]).notes).toEqual([]);
  });

  it('stay as they are when the name does not speak of ratios, and the figure says so', () => {
    const { places, notes } = draw('effect', [1, 2, 3]);
    expect(places[1] - places[0]).toBeCloseTo(places[2] - places[1]);
    expect(notes).toEqual(['"effect" is read as log2 values']);
  });

  it('are what the user says', () => {
    const chosen = draw('change', [1, 2, 3], { foldChangeKind: 'log2' });
    expect(chosen.places[1] - chosen.places[0]).toBeCloseTo(chosen.places[2] - chosen.places[1]);
    expect(chosen.notes).toEqual([]);
    expect(draw('logratio', [1, 2, 4], { foldChangeKind: 'ratio' }).notes).toEqual(['"logratio" is read as ratios and shown as log2']);
  });

  it('cannot be ratios below 0', () => {
    expect(draw('change', [-1, 2], { foldChangeKind: 'ratio' }).message).toBe('Ratios cannot be negative, but some values in "change" are.');
  });

  it('that are a ratio of 0 have no logarithm, so they are counted as left out', () => {
    const { places, notes } = draw('fold_change', [0, 2, 4], { foldChangeKind: 'ratio' });
    expect(places).toHaveLength(2);
    expect(notes).toContain('1 row without a usable value in "fold_change" or "p" is left out');
  });

  it('keep the direction of a limit when they are converted', () => {
    const GREY = '#BDC3C7';
    const { fills } = draw('fold_change', ['<0.25', '>0.25', '>4', '<4']);
    expect(fills.map((fill) => fill === GREY)).toEqual([false, true, false, true]);
  });
});
