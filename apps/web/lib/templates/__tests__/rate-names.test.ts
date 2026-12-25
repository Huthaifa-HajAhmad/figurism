import { describe, expect, it } from 'vitest';
import { isRateEntry, isRateName } from '../rate-names';

describe('names of columns', () => {
  it.each([
    // A unit with the exponent -1.
    'clearance (mL min-1)', 'clearance (mL min⁻¹)', 'dose (mg day-1)', 'dose (mg day^-1)', 'VO2 (mL kg-1 min-1)', 'visits year⁻¹',
    // An amount in a longer time.
    'urine_protein (mg/24 hours)', 'cortisol (ug/24 hr)', 'dose (mg/2 weeks)', 'visits/6 months', 'proteinuria (g/24 hours)', 'VO2 (L min-1)',
    // People and the time that they were observed.
    'incidence_per_1000_person_years', 'events/100_person-years', 'rate per 1,000 patient-years', 'person_years',
    // Units in the plural, and numbers behind the unit.
    'beats/mins', 'mL/mins', 'counts_per_mins', 'dose_mg/days', 'visits/year 2024', 'eGFR (mL/min 1.73m2)',
  ])('%s is a rate', (name) => expect(isRateName(name)).toBe(true));

  it.each([
    'Day -1', 'day-1', 'Weight day-1', 'Week -1', 'CRP_day_-1', 'Visit 1 / 6 months', 'Baseline / 12 weeks', 'CRP 3/6 months', 'Visit 3 / Day +14',
    'subject_day', 'days per person', 'Time/mins', 'OS/months', 'PFS/months', 'Age at diagnosis/years', 'Days/weeks', 'Duration/days',
    'Arm G/days', 'Group L/months', 'Time since last doses/hours',
  ])('%s is no rate', (name) => expect(isRateName(name)).toBe(false));
});

describe('entries', () => {
  it.each(['5 mg/day', '10 mg per week', 'every 3 weeks'])('%s is a rate', (entry) => expect(isRateEntry(entry)).toBe(true));
  it.each(['Visit 3 / Day +14', 'Visit 1 / Day -7', 'Visit 1 / 6 months', 'Week 4'])('%s is no rate', (entry) => expect(isRateEntry(entry)).toBe(false));
});
