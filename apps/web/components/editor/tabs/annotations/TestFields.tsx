import React from 'react';
import { isPairedTest } from '@/lib/charts/bracket-tests';
import type { PCorrection } from '@/lib/charts/group-tests';
import type { GroupTest } from '@/lib/figures/types';
import { ChoiceField } from '../../fields/ChoiceField';
import type { StyleControlsProps } from '../types';

const TESTS = [
  { value: '', label: 'None' },
  { value: 'welch', label: "Welch's t-test (two means)" },
  { value: 'mann-whitney', label: 'Mann-Whitney U test (two groups, by rank)' },
  { value: 'paired-t', label: 'Paired t-test (same subjects, mean change)' },
  { value: 'wilcoxon', label: 'Wilcoxon signed-rank test (same subjects, by rank)' },
  { value: 'anova', label: "One-way ANOVA, Tukey's test for pairs" },
];

const CORRECTIONS = [
  { value: '', label: 'Holm (standard)' },
  { value: 'bonferroni', label: 'Bonferroni' },
  { value: 'bh', label: 'Benjamini-Hochberg (FDR)' },
  { value: 'none', label: 'No correction' },
];

const INDEPENDENT_HINT = 'This test needs independent values, not several values of the same subject.';
const HINTS: Partial<Record<GroupTest, string>> = {
  welch: INDEPENDENT_HINT, 'mann-whitney': INDEPENDENT_HINT, anova: INDEPENDENT_HINT,
  'paired-t': 'Compares the values of the same subject. Subjects with only one value are left out.',
  wilcoxon: 'Compares the values of the same subject. Subjects with only one value are left out.',
};

interface TestFieldsProps extends Omit<StyleControlsProps, 'chartType'> {
  /** Columns that can name the subjects. */
  subjectColumns: string[];
  /** The column with subjects that the app found in the table. */
  foundSubject?: string;
}

/** The statistical test of the figure. The user decides, and the hints explain the choices. */
export function TestFields({ styles, updateStyles, subjectColumns, foundSubject }: TestFieldsProps) {
  const { groupTest, pCorrection, testSubject } = styles;
  const chooseTest = (test?: string) => {
    const chosen = test as GroupTest | undefined;
    updateStyles({ groupTest: chosen, ...(isPairedTest(chosen) && !testSubject && { testSubject: foundSubject }) });
  };
  return (
    <>
      <ChoiceField
        id="group-test"
        label="Statistical Test"
        value={groupTest}
        options={TESTS}
        hint={`All tests are two-sided. ${(groupTest && HINTS[groupTest]) ?? 'The figure names the test and the number of values.'}`}
        onChange={chooseTest}
      />
      {isPairedTest(groupTest) && (
        <ChoiceField
          id="test-subject"
          label="Column with the Subjects"
          value={testSubject}
          options={[{ value: '', label: 'Choose a column' }, ...subjectColumns.map((column) => ({ value: column, label: column }))]}
          hint="Such as the patient or the animal. Values with the same entry belong together."
          onChange={(column) => updateStyles({ testSubject: column })}
        />
      )}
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
