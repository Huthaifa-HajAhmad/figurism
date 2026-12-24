import { describe, expect, it } from 'vitest';
import { readableAxisName } from '../axis-names';

describe('a readable name for an axis', () => {
  it.each([
    ['tumor_volume_mm3', 'Tumor volume (mm³)'],
    ['dose_mg_kg', 'Dose (mg/kg)'],
    ['dose_mg_per_kg', 'Dose (mg/kg)'],
    ['glucose_mg_dl', 'Glucose (mg/dL)'],
    ['conc_nM', 'Concentration (nM)'],
    ['age_years', 'Age (years)'],
    ['time_h', 'Time (h)'],
    ['weight_g', 'Weight (g)'],
    ['body_fat_percent', 'Body fat (%)'],
    ['HbA1c_percent', 'HbA1c (%)'],
    ['bmi_change', 'BMI change'],
    ['log2FoldChange', 'Log2 fold change'],
    ['mRNA_level', 'mRNA level'],
    ['cells_per_ml', 'Cells per mL'],
    ['Tumor_Size', 'Tumor size'],
  ])('writes %s as %s', (column, name) => expect(readableAxisName(column)).toBe(name));

  it.each([
    // The app does not know these short forms, and a wrong word is worse than none.
    'tp53_expr', 'xq_level', 'temp_c', 'TUMOR_VOLUME_MM3',
    // "min" can be a minimum, and "S" belongs to the name of the protein.
    'protein_s', 'vitamin_g', 'mm3', '_',
    // Nothing would change.
    'lfcSE',
  ])('makes no suggestion for %s', (column) => expect(readableAxisName(column)).toBeNull());

  it('does not read a minimum as minutes', () => {
    expect(readableAxisName('heart_rate_min')).toBeNull();
    expect(readableAxisName('time_min')).toBe('Time (min)');
  });
});
