import { max, min, rollup } from 'd3';
import { toWords } from '../templates/column-words';
import type { ComparedGroup } from './compared-groups';
import { isLimit } from './limits';

/** What the table says about subjects, such as patients or animals, that gave more than one value. */
export interface SubjectFacts {
  column: string;
  inAllGroups: number;
  inSeveralGroups: number;
  total: number;
  /** Subjects with several values in the same group. */
  repeatedInGroup: number;
  /** One subject from the table, a repeated one when there is one. */
  example: string;
  /** False when the same name can also mean different subjects. Then the app asks. */
  isCertain: boolean;
}

/** A column of the table, read for the rows of each group. */
interface Candidate {
  column: string;
  kind: ReturnType<typeof nameKindOf>;
  groups: ComparedGroup[];
}

const SUBJECT_WORDS = /^(patient|pt|subject|subj|participant|donor|mouse|mice|rat|animal|individual|person|volunteer|proband)s?(id|no|nr|number|code)?$/;
const COUNTED_WORDS = /^(mice|(patient|pt|subject|subj|participant|donor|rat|animal|individual|person|volunteer|proband|sample|specimen|clone|pair|line|case)s)$/;
const ANIMAL_WORDS = /^(mouse|mice|rat|animal)/;
/** These name something that can repeat, but not always a subject. */
const UNCLEAR_WORDS = /^(sample|specimen|pair|replicate|rep|clone|id|code)s?(id)?$/;
/** Only together: "cases" can be a number of cases, and "line" a line in a file. */
const UNCLEAR_PAIRS = /^(cell line|case (id|no|nr|number|code))s?( |$)/;
/** Words that only say that a column holds names. "patient_age" has another word, so it is no list of patients. */
const NAMING_WORDS = /^(id|no|nr|number|code|name|label)s?$/;

/** What the name of a column says about its entries: "patient_id" names subjects, and "sample" can be a subject or something else. */
export function nameKindOf(column: string): 'subject' | 'unclear' | null {
  const words = toWords(column);
  if (UNCLEAR_PAIRS.test(words.join(' '))) return 'unclear';
  const others = words.filter((word) => !NAMING_WORDS.test(word));
  if (others.length > 0 && others.every((word) => SUBJECT_WORDS.test(word))) return 'subject';
  return words.length > 0 && words.every((word) => UNCLEAR_WORDS.test(word) || NAMING_WORDS.test(word)) && words.some((word) => UNCLEAR_WORDS.test(word)) ? 'unclear' : null;
}

/** "PT" is a patient, and in a laboratory also the prothrombin time in seconds. */
const isBarePt = (column: string) => /^pts?$/.test(toWords(column).join(' '));

/**
 * What a column with numbers holds, when its name can mean subjects: "sample" with 1, 2 and 3 names samples.
 * "patients" and "mice" count them, and "PT" with 11.2 is a measurement. "replicates" and "patient_ids" are mostly names.
 */
export function numbersNameSubjects(column: string, numbers: number[]): boolean {
  const kind = nameKindOf(column);
  const isAmount = COUNTED_WORDS.test(toWords(column).at(-1) ?? '');
  return kind !== null && !isAmount && ((kind === 'subject' && !isBarePt(column)) || numbers.every(Number.isInteger));
}

const areNumbers = (labels: string[]) => labels.every((label) => Number.isFinite(Number(label)));

/** False when the entries are amounts. A limit such as "<10" is always one. */
function canNameSubjects(column: string, labels: string[]): boolean {
  const exact = labels.filter((label) => !isLimit(label));
  return !areNumbers(exact) || (exact.length === labels.length && numbersNameSubjects(column, exact.map(Number)));
}

const labelsOf = ({ subjects = [] }: ComparedGroup) => subjects.filter((label) => label !== null);

/** The same names once in every group, such as genes. Numbers are measurements, such as a dose. */
function isCrossed({ groups }: Candidate): boolean {
  const lists = groups.map(labelsOf);
  const names = new Set(lists[0]);
  return names.size >= 3 && [...names].every((name) => !Number.isFinite(Number(name))) &&
    groups.every(({ values }, i) => lists[i].length === values.length && lists[i].length === names.size && new Set(lists[i]).size === names.size && lists[i].every((name) => names.has(name)));
}

/** "M1, M2, M3" or "A, B, C": every group can have its own count, so the second M1 can be another animal. Some numbers can be missing, also the first ones. */
function isSimpleCount(labels: string[]): boolean {
  if (labels.every((label) => /^[a-z]$/i.test(label))) return true;
  const parts = labels.map((label) => /^(\D*)0*(\d+)$/.exec(label));
  if (parts.includes(null)) return false;
  // "M1, M2, F1, F2": males and females can have a count of their own.
  const counts = rollup(parts, (list) => list.map((part) => Number(part![2])), (part) => part![1]);
  return [...counts.values()].every((numbers) => min(numbers)! <= 3 && max(numbers)! <= 2 * numbers.length);
}

/** People come back for the next visit. Each point in time can have its own animals. */
const comeBack = (column: string, areTimePoints: boolean) => areTimePoints && !toWords(column).some((word) => ANIMAL_WORDS.test(word));

function countSubjects({ column, groups, kind }: Candidate, areTimePoints: boolean): SubjectFacts {
  // The number of values of each subject in each group. Large tables have many subjects, so everything is counted once.
  const counts = groups.map((found) => rollup(labelsOf(found), (list) => list.length, (label) => label));
  const places = rollup(counts.flatMap((count) => [...count.keys()]), (list) => list.length, (label) => label);
  const all = [...places.keys()];
  const placesOf = (label: string) => places.get(label)!;
  const repeated = all.filter((label) => counts.some((count) => (count.get(label) ?? 0) > 1));
  const shared = all.filter((label) => placesOf(label) > 1);
  const inAll = shared.filter((label) => placesOf(label) === groups.length);
  return {
    column,
    inAllGroups: inAll.length,
    inSeveralGroups: shared.length,
    total: all.length,
    repeatedInGroup: repeated.length,
    example: repeated[0] ?? inAll[0] ?? shared[0] ?? all[0],
    // Inside one group there is only one count, so a repeated name is the same subject.
    isCertain: kind === 'subject' && !(isBarePt(column) && areNumbers(all)) && (comeBack(column, areTimePoints) || repeated.length > 0 || !isSimpleCount(all)),
  };
}

/**
 * Looks for a column with subjects: first by its name, then by its values. null when there is none.
 * A column with repeated entries comes first. A "sample" that is always new says nothing, because one patient can give several samples.
 */
export function findSubjects(columns: string[], readGroups: (column: string) => ComparedGroup[], areTimePoints: boolean): SubjectFacts | null {
  const kinds = columns.map((column) => ({ column, kind: nameKindOf(column) }));
  // Reading a column takes time in a large table, so the columns with a clear name are read first.
  const read = (wanted: Candidate['kind']): Candidate[] => kinds
    .filter(({ kind }) => kind === wanted)
    .map((found) => ({ ...found, groups: readGroups(found.column) }))
    .filter(({ column, groups }) => {
      const labels = groups.flatMap(labelsOf);
      return labels.length > 0 && (wanted === null || canNameSubjects(column, labels));
    });
  const count = (candidate: Candidate) => countSubjects(candidate, areTimePoints);
  const isRepeated = ({ inSeveralGroups, repeatedInGroup }: SubjectFacts) => inSeveralGroups + repeatedInGroup > 0;
  const named = read('subject');
  const subjects = named.map(count);
  // Different patients can still belong to one pair.
  const unclear = subjects.some(isRepeated) ? [] : read('unclear').filter(({ column }) => subjects.length === 0 || /pair/i.test(column));
  const repeated = [...subjects, ...unclear.map(count)].find(isRepeated);
  if (repeated) return repeated;
  // Patients who are all different answer the question. A replicate or a gene beside them says nothing else.
  if (subjects.length > 0) return subjects[0];
  const crossed = [...unclear, ...read(null)].find(isCrossed);
  return crossed ? count(crossed) : null;
}
