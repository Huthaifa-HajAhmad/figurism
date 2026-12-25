import type { GroupTest } from '@/lib/figures/types';
import type { GroupFacts } from './group-facts';
import type { SubjectFacts } from './subjects';

export interface TestChoice {
  test: GroupTest;
  /** The column that says which values belong together. */
  subjectColumn?: string;
  /** What the user says about the study with this choice. Only for a question. */
  answer?: string;
}

/**
 * One choice is a suggestion. Several choices, or one with an answer, belong to a question that only the user can answer.
 * No choice means that no available test fits, and "reason" says why.
 */
export interface TestSuggestion {
  /** Facts from the table. */
  reason: string;
  question?: string;
  choices: TestChoice[];
  /** What the table cannot say. */
  unknown?: string;
}

const listOf = (parts: (string | number)[]) => (parts.length > 1 ? `${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}` : String(parts[0]));
const sentences = (...parts: (string | false)[]) => parts.filter(Boolean).join(' ');

const DESIGN_UNKNOWN = 'The app cannot know how the study was done. The test needs independent values: each one from a different subject, and no relatives or animals of one cage.';

/** With fewer values, a test of ranks has too few possible orders to find anything. */
const FEWEST_RANKS = { separate: 4, paired: 6 };

/** From this ratio on, "a similar spread" is hard to defend. */
const UNEQUAL_SPREAD = 3;

const suggestNothing = (reason: string): TestSuggestion => ({ reason, choices: [] });

/** Reasons in the values themselves why no test fits. */
function findValueProblem({ groups, limitCount: limits, holdsMeans }: GroupFacts): string | null {
  if (holdsMeans) return 'The table holds means and not single values. A test needs the single values.';
  if (limits > 0) {
    return `${limits} ${limits === 1 ? 'value is a limit' : 'values are limits'} such as "<0.5". The chart and every test here leave them out, which can shift the result, so the app suggests no test.`;
  }
  const single = groups.filter(({ values }) => values.length < 2);
  if (single.length === groups.length) return 'Every group has only one value, so a test cannot tell a difference from chance.';
  return single.length > 0 ? `${listOf(single.map(({ name }) => `"${name}"`))} ${single.length === 1 ? 'has' : 'have'} only one value. A test needs at least 2 in every group.` : null;
}

const describeMissing = ({ inAllGroups, total }: SubjectFacts) => {
  const missing = total - inAllGroups;
  return missing > 0 && `${missing} of ${total} ${missing === 1 ? 'is' : 'are'} not in every group, and the test leaves out the values without a partner.`;
};

function suggestPaired({ groups, farDifferences }: GroupFacts, subjects: SubjectFacts): TestSuggestion {
  const { column, inAllGroups, example } = subjects;
  const paired: TestChoice = { test: 'paired-t', subjectColumn: column };
  const reason = sentences(
    `The same ${inAllGroups} entries of "${column}" (such as "${example}") are in ${groups.length === 2 ? 'both' : `all ${groups.length}`} groups, so each has ${groups.length} values that belong together.`,
    describeMissing(subjects),
    groups.length > 2 && 'The test compares two groups at a time, and the p values are corrected for the number of comparisons.',
  );
  const unknown = 'The app cannot know if other things changed between the measurements.';
  if (farDifferences.length === 0 || inAllGroups < FEWEST_RANKS.paired) return { reason, choices: [paired], unknown };
  return {
    reason: sentences(reason, `${farDifferences.length} of the changes ${farDifferences.length === 1 ? 'lies' : 'lie'} far from the others, which moves a mean strongly.`),
    question: 'Do you want to compare the mean change or the order of the changes?',
    choices: [{ ...paired, answer: 'Mean change' }, { ...paired, test: 'wilcoxon', answer: 'Order' }],
    unknown,
  };
}

/** A paired test uses only subjects with a value in both groups. It should not leave out most of them. */
const hasEnoughPairs = ({ inAllGroups, total }: SubjectFacts) => inAllGroups >= 2 && inAllGroups * 2 >= total;

/** The app cannot see if the same name is the same subject. The answer decides between two different tests. */
function askAboutSubjects(facts: GroupFacts, subjects: SubjectFacts): TestSuggestion {
  const { column, example, repeatedInGroup } = subjects;
  const separate = suggestSeparate(facts, null).choices[0];
  if (repeatedInGroup > 0) {
    return {
      reason: `Some entries of "${column}" (such as "${example}") have several values in the same group.`,
      question: 'Do these values come from the same subject?',
      choices: [{ ...separate, answer: 'No' }],
      unknown: 'If they do, they are not independent. Then use one value for each subject and group, for example the mean.',
    };
  }
  const asked = {
    reason: `The same entries of "${column}" are in several groups. The names can mean the same subjects, or a new count in every group.`,
    question: `Is "${example}" the same subject in every group?`,
  };
  const no = { ...separate, answer: 'No' };
  if (facts.hasTwoGroupColumns) return { ...asked, choices: [no], unknown: 'If it is, the values are not independent. With two columns of groups, this needs a mixed model, which is not available here. Then ask a statistician.' };
  return hasEnoughPairs(subjects)
    ? { ...asked, choices: [{ test: 'paired-t', subjectColumn: column, answer: 'Yes' }, no] }
    : { ...asked, choices: [no], unknown: 'If it is, the values are not independent, and a paired test leaves out most of them. Then ask a statistician.' };
}

/** The suggestion for subjects that gave more than one value. null when every subject gave one. */
function suggestForSubjects(facts: GroupFacts, subjects: SubjectFacts): TestSuggestion | null {
  const { column, inAllGroups, inSeveralGroups, repeatedInGroup, total, isCertain } = subjects;
  if (inSeveralGroups === 0 && repeatedInGroup === 0) return null;
  if (!isCertain) return askAboutSubjects(facts, subjects);
  if (facts.hasTwoGroupColumns) {
    return suggestNothing(`Entries of "${column}" have several values. With two columns of groups, this needs a mixed model, which is not available here. Ask a statistician.`);
  }
  if (repeatedInGroup > 0) {
    return suggestNothing(`${repeatedInGroup} ${repeatedInGroup === 1 ? 'entry' : 'entries'} of "${column}" ${repeatedInGroup === 1 ? 'has' : 'have'} several values in the same group. ` +
      'They are not independent, but every test here counts them as if they were. Use one value for each subject and group, for example the mean.');
  }
  if (!hasEnoughPairs(subjects)) {
    return suggestNothing(`${inSeveralGroups} of ${total} entries of "${column}" ${inSeveralGroups === 1 ? 'is' : 'are'} in more than one group, but only ${inAllGroups} in every group. ` +
      'Tests for separate groups count them twice, and a paired test leaves out most of the others.');
  }
  return suggestPaired(facts, subjects);
}

/** Values far away are a fact, but only the user knows if the mean is still the right question. */
function askAboutFarValues({ groups }: GroupFacts, suggestion: TestSuggestion): TestSuggestion {
  const far = groups.filter(({ farValues }) => farValues.length > 0);
  if (far.length === 0) return suggestion;
  const described = far.map(({ name, values, farValues }) =>
    `In "${name}", ${farValues.length} of ${values.length} values ${farValues.length === 1 ? 'lies' : 'lie'} far from the others${farValues.length <= 3 ? ` (${farValues.join(', ')})` : ''}`);
  const reason = `${suggestion.reason} ${described.join('. ')}, which moves a mean strongly.`;
  if (groups.some(({ values }) => values.length < FEWEST_RANKS.separate)) return { ...suggestion, reason };
  return {
    ...suggestion, reason,
    question: 'Do you want to compare the means or the order of the values?',
    choices: [{ ...suggestion.choices[0], answer: 'Means' }, { test: 'mann-whitney', answer: 'Order' }],
  };
}

function suggestForMany({ groups }: GroupFacts, reason: string): TestSuggestion {
  const spreads = groups.map(({ spread }) => spread ?? 0);
  const [smallest, largest] = [Math.min(...spreads), Math.max(...spreads)];
  const anova = { reason: `${reason} The ANOVA asks if any mean is different, and Tukey's test then compares the pairs.`, choices: [{ test: 'anova' as const }], unknown: DESIGN_UNKNOWN };
  if (largest < UNEQUAL_SPREAD * smallest || largest === 0) return anova;
  return {
    ...anova,
    reason: `${reason} The values of one group are spread at least ${UNEQUAL_SPREAD} times as widely as those of another. An ANOVA needs a similar spread, and Welch's t-test for each pair does not.`,
    question: 'Do you want to compare each pair, or all groups at once?',
    choices: [{ test: 'welch', answer: 'Each pair' }, { test: 'anova', answer: 'All at once' }],
  };
}

function suggestSeparate(facts: GroupFacts, subjects: SubjectFacts | null): TestSuggestion {
  const { groups, hasTwoGroupColumns } = facts;
  const reason = sentences(
    `You compare the means of ${groups.length} separate groups with ${listOf(groups.map(({ values }) => values.length))} values.`,
    subjects !== null && subjects.inSeveralGroups === 0 && subjects.repeatedInGroup === 0 && `Every entry in "${subjects.column}" appears only once.`,
    hasTwoGroupColumns && 'A two-way ANOVA could test both columns together, but it is not available here. This test compares the pairs that you mark.',
  );
  const welch = { reason, choices: [{ test: 'welch' as const }], unknown: DESIGN_UNKNOWN };
  return askAboutFarValues(facts, groups.length > 2 && !hasTwoGroupColumns ? suggestForMany(facts, reason) : welch);
}

function suggestNew(facts: GroupFacts): TestSuggestion {
  const { subjects, areTimePoints } = facts;
  const forSubjects = subjects && suggestForSubjects(facts, subjects);
  if (forSubjects) return forSubjects;
  const separate = suggestSeparate(facts, subjects);
  if (!areTimePoints || subjects) return separate;
  return {
    reason: 'The groups are points in time, and no column says which subject a value belongs to.',
    question: 'Were the same subjects measured each time?',
    choices: [{ test: separate.choices[0].test, answer: 'No' }],
    unknown: 'If they were, add a column with a name or number for each subject to the table. Then the app can use a paired test.',
  };
}

/**
 * Suggests a test from the design and the values, and never from a p-value. It is no test of normality either: choosing
 * a test with another test changes how often a false result appears, and with few values it finds nothing.
 * A chosen test is left alone, unless it takes the values of one subject for values of several.
 */
export function suggestTest(facts: GroupFacts, chosen?: GroupTest): TestSuggestion | null {
  if (facts.groups.length + facts.hiddenGroups.length < 2) return null;
  const isPaired = chosen === 'paired-t' || chosen === 'wilcoxon';
  if (chosen && (isPaired || !facts.subjects?.isCertain)) return null;
  const problem = findValueProblem(facts);
  if (chosen) return problem ? null : suggestForSubjects(facts, facts.subjects!);
  return problem ? suggestNothing(problem) : suggestNew(facts);
}
