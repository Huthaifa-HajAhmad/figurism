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
    // Words such as "visit" and "exposure" do not turn a clear unit into a time.
    'eGFR_visit_1 (mL/min)', 'follow_up_urine_protein (mg/24 hours)', 'drug_exposure (mg/2 weeks)', 'heart_rate_follow_up (beats/mins)', 'time_averaged_clearance (mL/min)',
    // Other ways to write the same units.
    'urine_protein_mg/24_hours', 'urine_protein (mg/24-hours)', 'proteinuria [g/24 hours]', 'excretion (mg/g/24 hours)', 'urine_sodium (mEq/24 hours)', 'insulin (U/24 hours)',
    'clearance (mL·min-1)', 'VO2 (mL.kg-1.min-1)', 'VO2_mL_kg-1_min-1', 'VO2 [L min-1]', 'uptake (nmol/g min-1)', 'dose (mg m-2 day-1)', 'k (min^(-1))',
    'events/patient-year',
  ])('%s is a rate', (name) => expect(isRateName(name)).toBe(true));

  it.each([
    'Day -1', 'day-1', 'Weight day-1', 'Week -1', 'CRP_day_-1', 'Visit 1 / 6 months', 'Baseline / 12 weeks', 'CRP 3/6 months', 'Visit 3 / Day +14',
    'subject_day', 'days per person', 'Time/mins', 'OS/months', 'PFS/months', 'Age at diagnosis/years', 'Days/weeks', 'Duration/days',
    'Arm G/days', 'Group L/months', 'Time since last doses/hours', 'Interval between visits/weeks', 'Hours since last doses/hours', 'Visit / subject_day', 'Time / patient_days',
    // A value on the day before the start.
    'weight_kg_day-1', 'CRP mg/L day-1', 'IL6 pg/mL day-1', 'CRP (mg/L) day-1',
  ])('%s is no rate', (name) => expect(isRateName(name)).toBe(false));
});

it('is fast for a long name', () => {
  // The time of the processor, because other programs can make the computer slow.
  const start = process.cpuUsage();
  for (const part of [' ', '1', 'mg/', 'mL kg-1 ', '/']) isRateName(`mg/${part.repeat(50_000)}x`);
  expect(process.cpuUsage(start).user / 1000).toBeLessThan(500);
});

describe('entries', () => {
  it.each(['5 mg/day', '10 mg per week', 'every 3 weeks', '2 cups a day', '5 mg day-1', '5mg day-1', '5 mg day⁻¹'])('%s is a rate', (entry) => expect(isRateEntry(entry)).toBe(true));
  it.each(['Visit 3 / Day +14', 'Visit 1 / Day -7', 'Visit 1 / 6 months', 'Week 4', 'Arm A Day 0', 'Group A Week 4', 'Day -1'])('%s is no rate', (entry) => expect(isRateEntry(entry)).toBe(false));
});

describe('a slash before one unit of time', () => {
  it.each([
    'Follow-up time / day', 'Follow-up/month', 'Treatment duration / week', 'Incubation time / hour', 'Retention time / minute', 'OS/mo', 'PFS/mo', 'Age/yr', 'Overall survival/month',
    'Survival time / month', 'Time to event / day', 'Time to progression / month', 'Age at diagnosis / yr',
  ])('%s is a time', (name) => expect(isRateName(name)).toBe(false));
  it.each(['screen_time/day', 'follow_up_visits/year', 'dose_mg/day', 'visits/year'])('%s is a rate', (name) => expect(isRateName(name)).toBe(true));
});

it.each(['5 mg/24 hours', '10 mg/24h', '20 mg/2 weeks', '50 ug/12 hr'])('reads the entry "%s" as an amount in a time', (entry) => expect(isRateEntry(entry)).toBe(true));
it.each(['10 mg / Day 7', '10 ng / 24 h', 'CRP mg/L / 6 months'])('does not read the entry "%s" as a rate, because it can name a dose and a time', (entry) => expect(isRateEntry(entry)).toBe(false));
