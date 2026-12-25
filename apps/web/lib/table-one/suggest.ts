import { deviation, group as groupBy, mean, min, quantile, sum } from 'd3';
import { readableAxisName } from '../charts/axis-names';
import { findFarValues } from '../charts/group-facts';
import { isLimit } from '../charts/limits';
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

/** With fewer values, nobody can see how they are spread. */
const FEWEST_FOR_SPREAD = 5;
/** Values that cannot be negative and have an SD of more than two thirds of the mean do not lie evenly around it. */
const LARGE_SPREAD = 2 / 3;
const short = (value: number) => String(Number(value.toPrecision(3)));

/** The median when the values show a reason for it. It looks at each group alone, because groups can differ. No test for a normal distribution decides. */
function chooseAverage(column: string, rows: Row[], group: string | null): Choice {
  const numbersOf = (part: Row[]) => part.map((row) => readNumber(row[column])).filter((value) => value !== null);
  const large = (group === null ? [rows] : [...groupBy(rows, (row) => readEntry(row[group])).values()]).map(numbersOf).filter((list) => list.length >= FEWEST_FOR_SPREAD);
  // Small groups are looked at together.
  const values = large.length > 0 ? large : [numbersOf(rows)];
  if (values[0].length < FEWEST_FOR_SPREAD) return { display: 'mean-sd', isIncluded: true, reason: 'There are too few values to see how they are spread.' };
  const far = values.flatMap(findFarValues);
  if (far.length > 0) return { display: 'median-iqr', isIncluded: true, reason: `${far.length === 1 ? 'One value lies' : `${far.length} values lie`} far from the others, such as ${short(far.at(-1)!)}. The median does not follow ${far.length === 1 ? 'it' : 'them'}.` };
  const flat = values.find((list) => quantile(list, 0.25) === quantile(list, 0.75) && deviation(list)! > 0);
  if (flat) return { display: 'median-iqr', isIncluded: true, reason: `At least half of the values are ${short(quantile(flat, 0.5)!)}, so a mean describes them badly.` };
  const skewed = values.find((list) => min(list)! >= 0 && deviation(list)! > LARGE_SPREAD * mean(list)!);
  if (skewed) return { display: 'median-iqr', isIncluded: true, reason: `The SD (${short(deviation(skewed)!)}) is large beside the mean (${short(mean(skewed)!)}), as with many small and a few large values.` };
  return { display: 'mean-sd', isIncluded: true, reason: 'No value lies far from the others.' };
}

/** False when one of them is text or a limit such as "<1". */
const areWhole = (entries: string[]) => entries.every((entry) => Number.isInteger(readNumber(entry)));

function chooseEntries({ entries, filled }: { entries: string[]; filled: number }): Choice {
  if (entries.length > MOST_SUGGESTED_ENTRIES || entries.length === filled) return leaveOut(`It has ${entries.length} different entries in ${filled} rows.`, entries.length <= MOST_ENTRIES ? 'entries' : null);
  const yes = findYes(entries);
  // The app cannot know that 1 means yes, so it shows both codes.
  if (yes !== null && yes !== '1') return { display: 'yes', isIncluded: true, reason: `Its entries are "${entries.join('" and "')}", so one row says it all.` };
  return { display: 'entries', isIncluded: true, reason: `It has ${entries.length} different ${entries.length === 1 ? 'entry' : 'entries'}.` };
}

function chooseNumbers({ name, role }: ColumnFacts, rows: Row[], group: string | null, entries: string[], filled: number): Choice {
  if (role === 'error') return leaveOut('It looks like the error or the limit of another value.', 'mean-sd');
  if (role === 'p') return leaveOut('It holds p-values.', 'mean-sd');
  if (role === 'code' || role === 'flag') return { display: 'entries', isIncluded: true, reason: 'Its numbers look like codes, so they are counted.' };
  const isScore = entries.length <= MOST_CODES && filled >= entries.length * FEWEST_PER_CODE && areWhole(entries) && !isTimeName(name);
  if (isScore) return { display: 'entries', isIncluded: true, reason: `It has only ${entries.length} different whole ${entries.length === 1 ? 'number' : 'numbers'}, so they are counted.` };
  return chooseAverage(name, rows, group);
}

function suggestRow(column: ColumnFacts, rows: Row[], group: string | null, isPersonal: boolean): RowSuggestion {
  const { name, profile, role } = column;
  const counts = countEntries(rows, name);
  const entries = [...counts.keys()];
  const filled = sum(counts.values());
  // The user can also call a column of words a number.
  const areNumbers = profile.inferredType === 'numerical' && role !== 'subject' && entries.some((entry) => readNumber(entry) !== null);
  const displays: Display[] = [
    ...(areNumbers ? NUMBER_DISPLAYS : []),
    ...(filled > 0 && entries.length <= MOST_ENTRIES ? ['entries' as const] : []), ...(findYes(entries) !== null ? ['yes' as const] : []),
  ];
  const choose = (): Choice => {
    if (filled === 0) return leaveOut('It is empty.', null);
    if (isPersonal) return leaveOut('It may hold personal data.', displays[0] ?? null);
    if (role === 'subject') return leaveOut('It names the participants.', displays[0] ?? null);
    if (role === 'date') return leaveOut('It holds dates.', displays[0] ?? null);
    if (!areNumbers && entries.every(isLimit)) return leaveOut('It holds only limits, and no exact value.', displays[0] ?? null);
    return areNumbers ? chooseNumbers(column, rows, group, entries, filled) : chooseEntries({ entries, filled });
  };
  return { column: name, label: readableAxisName(name) ?? (name.trim() || 'Column without a name'), displays, ...choose() };
}

/** Suggests for each column whether and how it stands in Table 1. "personalColumns" are the columns with findings of the search for personal data. */
export function suggestRows({ rows, columns }: TableFacts, group: string | null, personalColumns: string[]): RowSuggestion[] {
  // Table 1 leaves out participants without a group, so they do not decide how a column is shown.
  const counted = group === null ? rows : rows.filter((row) => readEntry(row[group]) !== null);
  return columns.filter(({ name }) => name !== group).map((column) => suggestRow(column, counted, group, personalColumns.includes(column.name)));
}

export interface GroupSuggestion {
  column: string | null;
  /** All columns that can sort the participants into groups. */
  options: string[];
}

/** More groups do not fit beside each other on a page. */
const MOST_GROUPS = 8;
/** All words must fit: "treatment_arm" names the groups of a study, and "age_group" does not. */
const STUDY_GROUP = /^(arm|treatment|group|cohort|condition|allocation)$/;
/** These words can stand beside it, as in "study_arm", and say nothing alone. */
const FILLERS = /^(study|trial|name|code|number|no|id)$/;

function namesStudyGroup(column: string): boolean {
  const words = toWords(column);
  return words.some((word) => STUDY_GROUP.test(word)) && words.every((word) => STUDY_GROUP.test(word) || FILLERS.test(word));
}

/** Finds the column with the groups of the study. When two columns could be it, only the user knows. */
export function suggestGroup({ rows, columns }: TableFacts, personalColumns: string[]): GroupSuggestion {
  const options = columns
    // A dose or a code such as 1 and 2 can also be the groups.
    .filter(({ name, role }) => ['name', 'code', 'flag', 'measure', 'attribute'].includes(role) && !personalColumns.includes(name))
    .filter(({ name, role, entries }) => {
      // The entries can hold a few words for a missing value.
      if (entries.length > 2 * MOST_GROUPS) return false;
      const counts = countEntries(rows, name);
      const areNames = role === 'name' || areWhole([...counts.keys()]);
      return areNames && counts.size >= 2 && counts.size <= MOST_GROUPS && [...counts.values()].some((count) => count >= 2);
    })
    .map(({ name }) => name);
  const clear = options.filter(namesStudyGroup);
  return { column: clear.length === 1 ? clear[0] : null, options };
}

/** Too few rows say nothing about a study. */
const FEWEST_PARTICIPANTS = 5;

/** The column that shows that each row is another participant, so that Table 1 fits the data. */
export function findParticipants({ rows, columns }: TableFacts): string | null {
  const found = columns.filter(({ name, role }) => role === 'subject' && nameKindOf(name) === 'subject').find(({ name }) => {
    const counts = countEntries(rows, name);
    return counts.size >= FEWEST_PARTICIPANTS && counts.size === sum(counts.values());
  });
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
export function findRepeats({ rows, columns }: TableFacts): Repeats | null {
  return columns.filter(({ name, role }) => (role === 'subject' || role === 'name') && isParticipantName(name))
    .map(({ name }) => ({ name, counts: countEntries(rows, name) }))
    .map(({ name, counts }) => ({ column: name, entries: counts.size, rows: sum(counts.values()) }))
    .find((found) => found.entries < found.rows) ?? null;
}
