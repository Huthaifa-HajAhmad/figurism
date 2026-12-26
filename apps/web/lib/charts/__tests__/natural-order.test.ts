import { describe, expect, it } from 'vitest';
import { findNaturalOrder } from '../natural-order';

const orderOf = (...names: string[]) => findNaturalOrder(names)?.order ?? null;

describe('the natural order of names', () => {
  it('sorts doses by their amount, also with different units', () => {
    expect(orderOf('10 mg', '5 mg', '0 mg')).toEqual(['0 mg', '5 mg', '10 mg']);
    expect(orderOf('1 µM', '100 nM', '10 nM')).toEqual(['10 nM', '100 nM', '1 µM']);
    expect(orderOf('10 mg/kg', '2.5 mg/kg')).toEqual(['2.5 mg/kg', '10 mg/kg']);
    expect(orderOf('100', '10', '1')).toEqual(['1', '10', '100']);
  });

  it('sorts time points and ranges', () => {
    expect(orderOf('Day 14', 'Day 7', 'Day -1')).toEqual(['Day -1', 'Day 7', 'Day 14']);
    expect(orderOf('D14', 'D7')).toEqual(['D7', 'D14']);
    expect(orderOf('2 weeks', '3 days')).toEqual(['3 days', '2 weeks']);
    expect(orderOf('After', 'Before')).toEqual(['Before', 'After']);
    expect(orderOf('post-treatment', 'pre-treatment')).toEqual(['pre-treatment', 'post-treatment']);
    expect(orderOf('60-79 years', '40-59 years')).toEqual(['40-59 years', '60-79 years']);
  });

  it('sorts names that are written with large and small letters', () => {
    expect(orderOf('WEEK 8', 'week 4', 'Week 0')).toEqual(['Week 0', 'week 4', 'WEEK 8']);
    expect(orderOf('t2', 'T1', 't0')).toEqual(['t0', 'T1', 't2']);
    expect(orderOf('10 mg/KG', '5 mg/kg')).toEqual(['5 mg/kg', '10 mg/KG']);
    // A length and a concentration.
    expect(orderOf('10 nm', '100 nM')).toBeNull();
  });

  it('sorts stages and levels', () => {
    expect(orderOf('Stage IV', 'Stage IIA', 'Stage I', 'Stage IIB')).toEqual(['Stage I', 'Stage IIA', 'Stage IIB', 'Stage IV']);
    expect(orderOf('high risk', 'low risk', 'medium risk')).toEqual(['low risk', 'medium risk', 'high risk']);
    expect(orderOf('Severe', 'Mild', 'Moderate')).toEqual(['Mild', 'Moderate', 'Severe']);
  });

  it('puts the control first and keeps the order of the table for names without an order', () => {
    expect(orderOf('Drug B', 'Drug A', 'Placebo')).toEqual(['Placebo', 'Drug B', 'Drug A']);
    expect(orderOf('10 mg', 'Vehicle', '1 mg')).toEqual(['Vehicle', '1 mg', '10 mg']);
    expect(orderOf('Week 12', 'Week 4', 'Baseline')).toEqual(['Baseline', 'Week 4', 'Week 12']);
    expect(orderOf('KO', 'WT')).toEqual(['WT', 'KO']);
    expect(findNaturalOrder(['KO', 'WT'])).toMatchObject({ control: 'WT', isSorted: false });
    expect(findNaturalOrder(['10 mg', '1 mg'])).toMatchObject({ control: null, isSorted: true });
  });

  it('stays silent when the names have no clear order', () => {
    expect(orderOf('CD8', 'CD4')).toBeNull();
    expect(orderOf('TP63', 'TP53')).toBeNull();
    expect(orderOf('H3K27me3', 'H3K4me3')).toBeNull();
    expect(orderOf('Liver', 'Kidney')).toBeNull();
    // A dose and a time cannot be compared.
    expect(orderOf('10 mg', '5 days')).toBeNull();
    // Two possible controls: the app cannot know which one the study compares with.
    expect(orderOf('Drug', 'Vehicle', 'Untreated')).toBeNull();
    expect(orderOf('Positive control', 'Drug')).toBeNull();
    expect(orderOf('DMSO + drug', 'Drug')).toBeNull();
    expect(orderOf('overweight', 'normal', 'underweight')).toBeNull();
    // Type I and type II are kinds, not steps.
    expect(orderOf('Type II', 'Type I')).toBeNull();
    expect(orderOf('Control')).toBeNull();
  });
});

describe('names that are easy to misread', () => {
  it('do not take a treated group for the control', () => {
    expect(orderOf('WT treated', 'WT untreated')).toBeNull();
    expect(orderOf('Control treated', 'KO')).toBeNull();
    expect(orderOf('Drug', 'Vehicle treated')).toEqual(['Vehicle treated', 'Drug']);
  });

  it.each(['Ctrl+', 'Control (+)', 'WT Δ', 'PBS + α', 'WT -/-'])('do not take %s for the control', (name) => {
    expect(orderOf('Drug', name)).toBeNull();
  });

  it('read letters with marks', () => expect(orderOf('Activated', 'Naïve')).toEqual(['Naïve', 'Activated']));

  it('sort ranges with different units by their size', () => {
    expect(orderOf('1-2 years', '6-12 months')).toEqual(['6-12 months', '1-2 years']);
    expect(orderOf('1-2 mg', '500-1000 µg')).toEqual(['500-1000 µg', '1-2 mg']);
    expect(orderOf('60+ years', '40-59 years', '<18 years', '18-39 years')).toEqual(['<18 years', '18-39 years', '40-59 years', '60+ years']);
  });

  it('sort numbers with an exponent', () => {
    expect(orderOf('1e-3 M', '1e-6 M', '1e-9 M')).toEqual(['1e-9 M', '1e-6 M', '1e-3 M']);
  });

  it('stay as they are when a comma can mean two things, or when a ratio has two amounts', () => {
    expect(orderOf('1,5 mg', '1,25 mg')).toBeNull();
    expect(orderOf('10 mg/10 g', '5 mg/1 g')).toBeNull();
  });

  it('do not take a letter in a code for a unit', () => {
    expect(orderOf('CYP3D1', 'CYP2D6')).toBeNull();
    expect(orderOf('Clone 2D', 'Clone 10H')).toBeNull();
    expect(orderOf('24 h', '3 h')).toEqual(['3 h', '24 h']);
  });

  it('take short Roman numbers for stages only when the name says so', () => {
    expect(orderOf('IV', 'IA')).toBeNull();
    expect(orderOf('V', 'I')).toBeNull();
    expect(orderOf('III', 'I', 'II')).toEqual(['I', 'II', 'III']);
    expect(orderOf('Stage II', 'Stage I', 'Stage 0')).toEqual(['Stage 0', 'Stage I', 'Stage II']);
    expect(orderOf('Stage IB1', 'Stage IA2', 'Stage IA1')).toEqual(['Stage IA1', 'Stage IA2', 'Stage IB1']);
    expect(orderOf('NYHA Class II', 'NYHA Class I')).toEqual(['NYHA Class I', 'NYHA Class II']);
  });

  it('put a follow-up after the treatment, and sort volumes and lengths', () => {
    expect(orderOf('Follow-up', 'After', 'Before')).toEqual(['Before', 'After', 'Follow-up']);
    expect(orderOf('2 mL', '100 µL')).toEqual(['100 µL', '2 mL']);
    expect(orderOf('1 µm', '500 nm')).toEqual(['500 nm', '1 µm']);
  });
});

it('sorts ranges with an open end, with and without a unit', () => {
  expect(orderOf('5+', '1-5', '<1')).toEqual(['<1', '1-5', '5+']);
  expect(orderOf('>10', '5-10', '<5')).toEqual(['<5', '5-10', '>10']);
  expect(orderOf('60+', '40-59', '<18', '18-39')).toEqual(['<18', '18-39', '40-59', '60+']);
  expect(orderOf('>=60 years', '40-59 years', '<=39 years')).toEqual(['<=39 years', '40-59 years', '>=60 years']);
  expect(orderOf('>1e3 mg', '1e2-1e3 mg', '<1e2 mg')).toEqual(['<1e2 mg', '1e2-1e3 mg', '>1e3 mg']);
});

it('reads an exponent directly before its unit', () => {
  expect(orderOf('1e-3M', '1e-6M', '1e-9M')).toEqual(['1e-9M', '1e-6M', '1e-3M']);
  expect(orderOf('1e3mg', '1e2mg')).toEqual(['1e2mg', '1e3mg']);
  // Names of cell clones, and no numbers.
  expect(orderOf('Clone 2E5B', 'Clone 1E7B')).toBeNull();
});

it('finds a control with an empty treatment and the word for what was treated', () => {
  expect(orderOf('Drug', 'Vehicle-treated mice')).toEqual(['Vehicle-treated mice', 'Drug']);
  expect(orderOf('Drug', 'Mock-treated cells')).toEqual(['Mock-treated cells', 'Drug']);
  expect(orderOf('Drug', 'WT treated mice')).toBeNull();
});

it('reads "Day +14" as the day 14', () => {
  expect(findNaturalOrder(['Day +14', 'Day 0', 'Day -7'])).toEqual({ order: ['Day -7', 'Day 0', 'Day +14'], control: null, isSorted: true });
  expect(orderOf('+14 days', '0 days', '-7 days')).toEqual(['-7 days', '0 days', '+14 days']);
});

it.each([['Drug + 5 mg', 'Drug 10 mg'], ['Drug 5 mg', 'Drug +5 mg'], ['Media 10% FBS', 'Media +5% FBS'], ['5 mg', '+10 mg'], ['CD4 +', 'CD8 +']])('takes the plus in %s and %s for something that was added', (...names) => {
  expect(findNaturalOrder(names)).toBeNull();
});

it('sorts ranges of numbers with an exponent and without a unit', () => {
  expect(orderOf('>5e-3', '1e-3-5e-3', '<1e-3')).toEqual(['<1e-3', '1e-3-5e-3', '>5e-3']);
  expect(orderOf('>1E6', '1E3-1E6', '<1E3')).toEqual(['<1E3', '1E3-1E6', '>1E6']);
});

it.each([['wk'], ['mo'], ['yr'], ['s'], ['min']])('reads the plus in "+2 %s" as a sign', (unit) => {
  expect(orderOf(`+2 ${unit}`, `0 ${unit}`, `-1 ${unit}`)).toEqual([`-1 ${unit}`, `0 ${unit}`, `+2 ${unit}`]);
});
