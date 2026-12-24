import React from 'react';
import type { PCorrection } from '@/lib/charts/group-tests';
import type { GroupTest } from '@/lib/figures/types';
import { ChoiceField } from '../../fields/ChoiceField';
import type { StyleControlsProps } from '../types';

const TESTS = [
  { value: '', label: 'None' },
  { value: 'welch', label: "Welch's t-test (two means)" },
  { value: 'mann-whitney', label: 'Mann-Whitney U test (two groups, by rank)' },
  { value: 'anova', label: "One-way ANOVA, Tukey's test for pairs" },
];

const CORRECTIONS = [
  { value: '', label: 'Holm (standard)' },
  { value: 'bonferroni', label: 'Bonferroni' },
  { value: 'bh', label: 'Benjamini-Hochberg (FDR)' },
  { value: 'none', label: 'No correction' },
];

/** The statistical test of the figure. The user decides, and the hints explain the choices. */
export function TestFields({ styles, updateStyles }: Omit<StyleControlsProps, 'chartType'>) {
  const { groupTest, pCorrection } = styles;
  return (
    <>
      <ChoiceField
        id="group-test"
        label="Statistical Test"
        value={groupTest}
        options={TESTS}
        hint="All tests are two-sided and need independent values, not paired or repeated measurements. The figure names the test and the number of values."
        onChange={(test) => updateStyles({ groupTest: test as GroupTest | undefined })}
      />
      {groupTest && groupTest !== 'anova' && (
        <ChoiceField
          id="p-correction"
          label="Correction for Many Tests"
          value={pCorrection}
          options={CORRECTIONS}
          hint="Counts all calculated brackets of this figure. One bracket needs no correction."
          onChange={(correction) => updateStyles({ pCorrection: correction as PCorrection | undefined })}
        />
      )}
    </>
  );
}
