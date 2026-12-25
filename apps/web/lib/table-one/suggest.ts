import { deviation, group as groupBy, mean, min } from 'd3';
import { readableAxisName } from '../charts/axis-names';
import { findFarValues } from '../charts/group-facts';
import { nameKindOf } from '../charts/subjects';
import { readNumber, type Row } from '../charts/values';
import { toWords } from '../templates/column-words';
import { isTimeName, type ColumnFacts, type TableFacts } from '../templates/table-facts';
import { countEntries, findYes, readEntry } from './entries';
import type { Display, RowSuggestion } from './types';

const NUMBER_DISPLAYS: Display[] = ['mean-sd', 'median-iqr', 'median-range'];
/** A longer list of entries is no summary any more. */
const MOST_ENTRIES = 30;
const MOST_SUGGESTED_ENTRIES = 15;
/** Whole numbers with so few different values are more often a score such as 0 to 4 than a measurement. */
const MOST_CODES = 6;
const FEWEST_PER_CODE = 3;

type Choice = Pick<RowSuggestion, 'display' | 'isIncluded' | 'reason'>;
const leaveOut = (reason: string, display: Display | null): Choice => ({ display, isIncluded: false, reason });

const FEWEST_FOR_SKEW = 5;
/** Values that cannot be negative and have an SD of more than two thirds of the mean do not lie evenly around it. */
const LARGE_SPREAD = 2 / 3;
const short = (value: number) => String(Number(value.toPrecision(3)));

/** The median when the values show a reason for it. It looks at each group alone, because groups can differ. No test for a normal distribution decides. */
function chooseAverage(column: string, rows: Row[], group: string | null): Choice {
  const parts = group === null ? [rows] : [...groupBy(rows, (row) => readEntry(row[group])).entries()].filter(([name]) => name !== null).map(([, part]) => part);
  const values = parts.map((part) => part.map((row) => readNumber(row[column])).filter((value) => value !== null));
  const far = values.flatMap(findFarValues);
  if (far.length > 0) return { display: 'median-iqr', isIncluded: true, reason: `${far.length === 1 ? 'One value lies' : `${far.length} values lie`} far from the others, such as ${short(far.at(-1)!)}. The median does not follow ${far.length === 1 ? 'it' : 'them'}.` };
  const skewed = values.find((list) => list.length >= FEWEST_FOR_SKEW && min(list)! >= 0 && deviation(list)! > LARGE_SPREAD * mean(list)!);
  if (skewed) return { display: 'median-iqr', isIncluded: true, reason: `The SD (${short(deviation(skewed)!)}) is large beside the mean (${short(mean(skewed)!)}), as with many small and a few large values.` };
  return { display: 'mean-sd', isIncluded: true, reason: 'No value lies far from the others.' };
}

function chooseEntries({ entries, filled }: { entries: string[]; filled: number }): Choice {
  if (entries.length > MOST_SUGGESTED_ENTRIES || entries.length === filled) return leaveOut(`It has ${entries.length} different entries in ${filled} rows.`, entries.length <= MOST_ENTRIES ? 'entries' : null);
  const yes = findYes(entries);
  // The app cannot know that 1 means yes, so it shows both codes.
  if (yes !== null && yes !== '1') return { display: 'yes', isIncluded: true, reason: `Its entries are "${entries.join('" and "')}", so one row says it all.` };
  return { display: 'entries', isIncluded: true, reason: `It has ${entries.length} different ${entries.length === 1 ? 'entry' : 'entries'}.` };
}

function chooseNumbers({ name, role, numbers }: ColumnFacts, rows: Row[], group: string | null, entries: string[], filled: number): Choice {
  if (role === 'error') return leaveOut('It looks like the error or the limit of another value.', 'mean-sd');
  if (role === 'p') return leaveOut('It holds p-values.', 'mean-sd');
  if (role === 'code' || role === 'flag') return { display: 'entries', isIncluded: true, reason: 'Its numbers look like codes, so they are counted.' };
  const isScore = entries.length <= MOST_CODES && filled >= entries.length * FEWEST_PER_CODE && numbers.every(Number.isInteger) && !isTimeName(name);
  if (isScore) return { display: 'entries', isIncluded: true, reason: `It has only ${entries.length} different whole ${entries.length === 1 ? 'number' : 'numbers'}, so they are counted.` };
  return chooseAverage(name, rows, group);
}

function suggestRow(column: ColumnFacts, rows: Row[], group: string | null, isPersonal: boolean): RowSuggestion {
  const { name, profile, role } = column;
  const counts = countEntries(rows, name);
  const entries = [...counts.keys()];
  const filled = [...counts.values()].reduce((sum, count) => sum + count, 0);
  const areNumbers = profile.inferredType === 'numerical' && role !== 'subject';
  const displays: Display[] = [
    ...(areNumbers && filled > 0 ? NUMBER_DISPLAYS : []),
    ...(filled > 0 && entries.length <= MOST_ENTRIES ? ['entries' as const] : []), ...(findYes(entries) !== null ? ['yes' as const] : []),
  ];
  const choose = (): Choice => {
    if (filled === 0) return leaveOut('It is empty.', null);
    if (isPersonal) return leaveOut('It may hold personal data.', displays[0] ?? null);
    if (role === 'subject') return leaveOut('It names the participants.', displays[0] ?? null);
    if (role === 'date') return leaveOut('It holds dates.', displays[0] ?? null);
    return areNumbers ? chooseNumbers(column, rows, group, entries, filled) : chooseEntries({ entries, filled });
  };
  return { column: name, label: readableAxisName(name) ?? name, displays, ...choose() };
}

/** Suggests for each column whether and how it stands in Table 1. "personalColumns" are the columns with findings of the search for personal data. */
export function suggestRows({ rows, columns }: TableFacts, group: string | null, personalColumns: string[]): RowSuggestion[] {
  return columns.filter(({ name }) => name !== group).map((column) => suggestRow(column, rows, group, personalColumns.includes(column.name)));
}

export interface GroupSuggestion {
  column: string | null;
  /** All columns that can sort the participants into groups. */
  options: string[];
}

/** More groups do not fit beside each other on a page. */
const MOST_GROUPS = 8;
/** All words must fit: "treatment_arm" names the groups of a study, and "age_group" does not. */
const STUDY_GROUP = /^(arm|treatment|group|cohort|condition|allocation|study|trial|name)$/;

/** Finds the column with the groups of the study. When two columns could be it, only the user knows. */
export function suggestGroup({ rows, columns }: TableFacts, personalColumns: string[]): GroupSuggestion {
  const options = columns
    .filter(({ name, role }) => ['name', 'code', 'flag'].includes(role) && !personalColumns.includes(name))
    .filter(({ name, entries }) => {
      if (entries.length > MOST_GROUPS + 2) return false;
      const counts = [...countEntries(rows, name).values()];
      return counts.length >= 2 && counts.length <= MOST_GROUPS && counts.some((count) => count >= 2);
    })
    .map(({ name }) => name);
  const clear = options.filter((name) => toWords(name).every((word) => STUDY_GROUP.test(word)));
  return { column: clear.length === 1 ? clear[0] : null, options };
}

/** Too few rows say nothing about a study. */
const FEWEST_PARTICIPANTS = 5;

/** The column that shows that each row is another participant, so that Table 1 fits the data. */
export function findParticipants({ columns }: TableFacts): string | null {
  const found = columns.find(({ name, role, entries, filledCount }) => role === 'subject' && nameKindOf(name) === 'subject' && filledCount >= FEWEST_PARTICIPANTS && entries.length === filledCount);
  return found?.name ?? null;
}

export interface Repeats {
  column: string;
  entries: number;
  rows: number;
}

/** "id" and "case_no" stand for participants in most tables. A repeated "pair" or "sample" is something else. */
const isParticipantName = (name: string) => nameKindOf(name) === 'subject' || (nameKindOf(name) === 'unclear' && toWords(name).every((word) => /^(id|no|nr|number|code|case)$/.test(word)));

/** Finds participants who have several rows, such as one for each visit. Table 1 would count them more than once. */
export function findRepeats({ columns }: TableFacts): Repeats | null {
  const repeated = columns.find(({ name, role, entries, filledCount }) => (role === 'subject' || role === 'name') && isParticipantName(name) && entries.length < filledCount);
  return repeated ? { column: repeated.name, entries: repeated.entries.length, rows: repeated.filledCount } : null;
}
