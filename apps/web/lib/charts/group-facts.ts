import { ascending, deviation, pairs as neighbours, quantileSorted } from 'd3';
import { toWords } from '../templates/column-words';
import { comparisonColumns, groupNameOf, pairValues, readComparedGroups, type ComparedGroup } from './compared-groups';
import { isLimit } from './limits';
import { findSubjects, type SubjectFacts } from './subjects';
import type { Row } from './values';

export interface GroupFact extends ComparedGroup {
  /** Values that lie far from the others. Strongly skewed data has them too. */
  farValues: number[];
  /** The standard deviation. null for one value. */
  spread: number | null;
}

/** What a table says about the groups of a chart. It holds facts only, and no result of a test. */
export interface GroupFacts {
  groups: GroupFact[];
  /** Limits such as "<0.5" in all groups, which the chart leaves out. */
  limitCount: number;
  /** Groups that the chart does not show, because they hold only limits. */
  hiddenGroups: string[];
  /** True for bars that have a category and a group. */
  hasTwoGroupColumns: boolean;
  /** True when the table holds a mean and an error for each bar. */
  holdsMeans: boolean;
  /** True for groups such as "before" and "after". */
  areTimePoints: boolean;
  subjects: SubjectFacts | null;
  /** Subjects whose change between two groups lies far from the changes of the others. */
  farDifferences: number[];
}

/** With fewer values, the middle half says too little. */
const FEWEST_FOR_SPREAD = 5;

/** The "outer fences" of Tukey: more than 3 times the middle half away from it. The points outside of a box plot start at half of this. */
function findFarValues(values: number[]): number[] {
  if (values.length < FEWEST_FOR_SPREAD) return [];
  const sorted = [...values].sort(ascending);
  const [q1, q3] = [quantileSorted(sorted, 0.25)!, quantileSorted(sorted, 0.75)!];
  const reach = 3 * (q3 - q1);
  return reach > 0 ? sorted.filter((value) => value < q1 - reach || value > q3 + reach) : [];
}

const TIME_WORDS = /^(before|after|pre|post|baseline|followup|follow|week|day|month|year|visit|hour|timepoint|admission|discharge)s?$|^(week|day|month|visit)\d+$/;
const isTimePoint = (name: string) => toWords(name).some((word) => TIME_WORDS.test(word));

/** Every group is compared with the next one, which shows an unusual subject in any of them. */
const findFarDifferences = (groups: ComparedGroup[]) => neighbours(groups).flatMap(([a, b]) => {
  const { first, second } = pairValues(a, b);
  return findFarValues(first.map((value, i) => second[i] - value));
});

/** Reads the facts that decide which test fits. null when the chart compares no groups or a column is missing. */
export function readGroupFacts(templateId: string, data: Row[], mappings: Record<string, string>): GroupFacts | null {
  const columns = comparisonColumns(templateId, mappings);
  if (!columns || data.length === 0) return null;
  const { names, value, error } = columns;
  const groups = readComparedGroups(data, columns);
  const limitedNames = data.filter((row) => isLimit(row[value])).map((row) => groupNameOf(row, names)).filter((name) => name !== null);
  const areTimePoints = names.length === 1 && groups.length > 0 && groups.every(({ name }) => isTimePoint(name));
  const others = [...new Set(data.flatMap(Object.keys))].filter((column) => !Object.values(mappings).includes(column));
  const readWith = (column: string) => readComparedGroups(data, columns, column);
  const subjects = groups.length > 1 ? findSubjects(others, readWith, areTimePoints) : null;
  return {
    groups: groups.map((group) => ({
      ...group,
      farValues: findFarValues(group.values),
      spread: deviation(group.values) ?? null,
    })),
    limitCount: limitedNames.length,
    hiddenGroups: [...new Set(limitedNames)].filter((name) => !groups.some((group) => group.name === name)),
    hasTwoGroupColumns: names.length > 1,
    holdsMeans: Boolean(error),
    areTimePoints,
    subjects,
    farDifferences: subjects ? findFarDifferences(readWith(subjects.column)) : [],
  };
}
