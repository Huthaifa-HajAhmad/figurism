import { cellToText } from './cell-text';
import type { PiiMatch, PiiType } from './types';

/** Types whose values become numbers such as "SUBJECT_001". Only such a column tells who a row is. */
const NAMES_PERSON: PiiType[] = ['NAME', 'MEDICAL_RECORD_NUMBER'];

const RELATIVE = '(father|mother|dad|mom|paternal|maternal|pat|mat|parent|spouse|partner|husband|wife|twin|sibling|brother|sister)( ?\\d)?';
/** Columns that name another person of the table, such as "father", "mother id" or "paternal id". "mother age" does not. */
const NAMES_RELATIVE = new RegExp(`^${RELATIVE}( ?(id|name|number|no|mrn|patient id))?$`, 'i');
const NAMES_RELATIVE_ID = new RegExp(`^${RELATIVE} ?(id|number|no|mrn|patient id)$`, 'i');

/** What tables write when a person is not known. "0" comes from the program PLINK. Such a text stands for nobody. */
export const isNobody = (text: string) => /^(0|-9|[.?-]|na|n\/a|nan|none|null|unknown)$/i.test(text);

/** Small numbers such as 1 and 2 are codes for many things. A value counts as somebody only when it can hardly mean anything else. */
const isTelling = (text: string) => /\d{4}|\p{L}.*[\d\s]|\d.*\p{L}/u.test(text);

const countShared = (values: Set<string>, others: Set<string>) => [...values].filter((value) => others.has(value)).length;

interface Column {
  index: number;
  /** The simplified name, see splitColumnName. */
  name: string;
  values: Set<string>;
  match?: PiiMatch;
}

const readColumns = (names: string[], rows: unknown[][], matches: PiiMatch[]): Column[] =>
  names.map((name, index) => ({
    index, name,
    values: new Set(rows.map((row) => cellToText(row[index])).filter((text) => text && !isNobody(text))),
    match: matches.find(({ columnIndex }) => columnIndex === index),
  }));

const isPerson = ({ match }: Column) => match !== undefined && NAMES_PERSON.includes(match.piiType);

/** "H4471" and "H98" have the same shape: letters and numbers in the same order. */
const shapeOf = (text: string) => text.replace(/\p{L}+/gu, 'a').replace(/\d+/g, '9');

const shapesOf = (values: Set<string>) => new Set([...values].map(shapeOf));

/** True when all values are written like the record numbers of the other column. Answers such as "yes" or an age are not. */
function looksLike(values: Set<string>, recordNumbers: Set<string>): boolean {
  const shapes = shapesOf(recordNumbers);
  return [...values].every((value) => isTelling(value) && shapes.has(shapeOf(value)));
}

/**
 * The values that can stand for a person of the source. Beside names, two words such as "wild type" could be a name too.
 * Beside record numbers they are a label, unless the source also holds such words.
 */
function findPossiblePeople(values: Set<string>, source: Column): Set<string> {
  const shapes = shapesOf(source.values);
  const isPossible = (text: string) => source.match!.piiType === 'NAME' || /\d/.test(text) || shapes.has(shapeOf(text));
  return new Set([...values].filter((text) => isTelling(text) && isPossible(text)));
}

/** The column with personal data that a column about a relative points to. */
function findSourceOfRelative(column: Column, sources: Column[], harmless: Column[]): Column | undefined {
  const shared = (other: Column) => countShared(column.values, other.values);
  const [best] = [...sources].sort((a, b) => shared(b) - shared(a));
  if (shared(best) > 0) {
    // "father id" can also point to a column with harmless codes, such as "individual id".
    // The codes 1 and 2 for the sex name nobody: they are fewer than the people, and small numbers.
    const canNamePeople = ({ values }: Column) => values.size >= best.values.size || [...values].some(isTelling);
    return harmless.some((other) => shared(other) > shared(best) && canNamePeople(other)) ? undefined : best;
  }
  if (harmless.some((other) => shared(other) > 0)) return undefined;
  // The parents have no row of their own. Their numbers are still of the same kind.
  if (column.match) return sources.find(({ match }) => match!.piiType === column.match!.piiType);
  const numbered = sources.filter(({ match }) => match!.piiType === 'MEDICAL_RECORD_NUMBER');
  return NAMES_RELATIVE_ID.test(column.name) ? numbered[0] : numbered.find((source) => looksLike(column.values, source.values));
}

/** The column with personal data that a column repeats, whatever its name is. */
function findRepeated({ values }: Column, sources: Column[]): Column | undefined {
  return sources.find((source) => {
    const people = findPossiblePeople(values, source);
    return people.size > 0 && countShared(people, source.values) >= people.size / 2;
  });
}

/** The values of a column that are neither in the source nor written like its people. */
function findKeptValues({ values }: Column, source: Column): Set<string> {
  const people = findPossiblePeople(values, source);
  return new Set([...values].filter((value) => !people.has(value) && !source.values.has(value)));
}

const linkTo = (source: Column, { index, values }: Column, columnName: string): PiiMatch => ({
  ...source.match!, columnIndex: index, columnName, detectionMethod: 'value_pattern', confidence: 0.8,
  sampleMatches: [...values].slice(0, 3), linkedTo: source.index,
});

/**
 * Finds columns that name the same people as a column with personal data, such as the mother of a patient.
 * They must change together: otherwise the original numbers stay in the table, and a family loses its parents.
 */
export function linkColumns(headers: string[], names: string[], rows: unknown[][], matches: PiiMatch[]): PiiMatch[] {
  if (!matches.some(({ columnIndex, piiType }) => columnIndex >= 0 && NAMES_PERSON.includes(piiType))) return matches;
  const columns = readColumns(names, rows, matches);
  const isRelative = ({ name, values }: Column) => NAMES_RELATIVE.test(name) && values.size > 0;
  const sources = columns.filter((column) => isPerson(column) && !isRelative(column));
  if (sources.length === 0) return matches;

  const others = columns.filter((column) => !column.match && !isRelative(column));
  const linked = columns.flatMap((column) => {
    if (column.match && !(isPerson(column) && isRelative(column))) return [];
    const source = isRelative(column) ? findSourceOfRelative(column, sources, others) : findRepeated(column, sources);
    if (!source) return [];
    return [{ ...linkTo(source, column, headers[column.index]), keptValues: isRelative(column) ? undefined : findKeptValues(column, source) }];
  });
  const isLinked = new Set(linked.map(({ columnIndex }) => columnIndex));
  return [...matches.filter(({ columnIndex }) => !isLinked.has(columnIndex)), ...linked].sort((a, b) => a.columnIndex - b.columnIndex);
}
