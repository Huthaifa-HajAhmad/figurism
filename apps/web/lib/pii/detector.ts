import type { PiiMatch, PiiScanResult, PiiType } from './types';
import {
  ANNOUNCES_DATE,
  COLUMN_NAME_PATTERNS,
  EXCEL_DATE,
  HOLDS_DESCRIPTIONS,
  IS_ABOUT_GENES,
  IS_NAME_COLUMN,
  LOOSE_DATE,
  MAY_HOLD_PERSON_NAMES,
  NAMES_DATED_EVENT,
  NAMES_SOMETHING_ELSE,
  PERSON_NAME,
  VALUE_PATTERNS,
} from './patterns';
import { COLUMN_NAMES, findPeople, holdsManyPeople, holdsPersonNames, isTableAboutPeople } from './person-names';

const RECOMMENDATION_MAP: Record<PiiType, PiiMatch['recommendation']> = {
  NAME: 'replace',
  DATE_OF_BIRTH: 'replace',
  DATE: 'replace',
  MEDICAL_RECORD_NUMBER: 'replace',
  EMAIL: 'strip',
  PHONE: 'strip',
  ADDRESS: 'strip',
  SSN: 'strip',
  NATIONAL_ID: 'strip',
  FREE_TEXT: 'flag_for_review',
};

const MAX_SAMPLES = 3;

/** "patientDob" and "patient_dob" both become "patient dob". */
function splitColumnName(name: string): string {
  return name.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[_.\-\s]+/g, ' ').trim();
}

/** The CSV reader turns some dates into Date objects, so they are written back as text here. */
export function cellToText(value: unknown): string {
  if (value === null || value === undefined) return '';
  return value instanceof Date ? value.toISOString() : String(value).trim();
}

/** The value patterns to try in one column. Person names and short dates count only where the column name makes them likely. */
function patternsFor(columnName: string): [PiiType, RegExp][] {
  const mayHoldNames = MAY_HOLD_PERSON_NAMES.test(columnName) && !NAMES_SOMETHING_ELSE.test(columnName);
  const announcesDate = ANNOUNCES_DATE.test(columnName);
  const extra: [PiiType, RegExp, boolean][] = [
    ['NAME', PERSON_NAME, mayHoldNames],
    ['DATE', LOOSE_DATE, announcesDate || NAMES_DATED_EVENT.test(columnName)],
    ['DATE', EXCEL_DATE, announcesDate],
  ];
  return [...VALUE_PATTERNS, ...extra.filter(([, , isLikely]) => isLikely).map(([type, pattern]): [PiiType, RegExp] => [type, pattern])];
}

const ANY_TEXT = /\S/;

type Pattern = [PiiType, RegExp];

/** What the whole table is about. The same words mean different things in a list of patients and in a list of pathways. */
interface TableTopic {
  isAboutPeople: boolean;
  isAboutGenes: boolean;
}

function typeOfName(name: string, { isAboutPeople }: TableTopic): PiiType | undefined {
  if (isAboutPeople && /^description$/i.test(name)) return 'FREE_TEXT';
  return COLUMN_NAME_PATTERNS.find(([, pattern]) => pattern.test(name))?.[0];
}

/** True when the cells of a column are people, whatever their letters look like. */
function areCellsPeople(name: string, texts: string[], { isAboutPeople }: TableTopic): boolean {
  if (IS_NAME_COLUMN.test(name)) return holdsPersonNames(texts, isAboutPeople && /^names?$/i.test(name));
  // A sample often has the name of its patient.
  return (/^sample( (id|name|label))?$/i.test(name) || !NAMES_SOMETHING_ELSE.test(name)) && holdsManyPeople(texts);
}

/** The patterns to try in the cells of a column. */
function candidatesFor(name: string, typeFromName: PiiType | undefined, texts: string[], topic: TableTopic): Pattern[] {
  if (typeFromName) {
    // The name already decided the type. Values can only confirm it.
    const valueType = typeFromName === 'DATE_OF_BIRTH' ? 'DATE' : typeFromName;
    return [...VALUE_PATTERNS, ['NAME', PERSON_NAME] as Pattern].filter(([type]) => type === valueType);
  }
  if (areCellsPeople(name, texts, topic)) return [['NAME', ANY_TEXT]];
  const describesGenes = topic.isAboutGenes && !topic.isAboutPeople && HOLDS_DESCRIPTIONS.test(name);
  return patternsFor(name).filter(([type]) => type !== 'FREE_TEXT' || !describesGenes);
}

/** Such values must be removed completely. A year or a number would not be enough. */
const mustGo = (type: PiiType) => RECOMMENDATION_MAP[type] !== 'replace';

/** Finds the kind of personal data in the cells. When a column holds several kinds, the one that must be removed counts. */
function scanCells(texts: string[], candidates: Pattern[]): { type?: PiiType; samples: string[] } {
  const found = new Map<PiiType, Set<string>>();
  let open = candidates;
  for (const text of texts) {
    if (open.length === 0) break;
    const type = open.find(([, pattern]) => pattern.test(text))?.[0];
    if (!type) continue;
    const samples = (found.get(type) ?? new Set()).add(text);
    found.set(type, samples);
    if (samples.size === MAX_SAMPLES) open = mustGo(type) ? [] : open.filter(([other]) => mustGo(other));
  }
  const types = [...found.keys()];
  const type = types.find(mustGo) ?? types[0];
  return { type, samples: type ? [...found.get(type)!] : [] };
}

function scanColumn(header: string, columnIndex: number, rows: unknown[][], topic: TableTopic): PiiMatch | null {
  const name = splitColumnName(header);
  const typeFromName = typeOfName(name, topic);
  const texts = rows.map((row) => cellToText(row[columnIndex])).filter(Boolean);
  const { type: typeFromValues, samples } = scanCells(texts, candidatesFor(name, typeFromName, texts, topic));

  const piiType = typeFromName ?? typeFromValues;
  if (!piiType) return null;
  const foundBothWays = typeFromName && typeFromValues;
  return {
    columnIndex,
    columnName: header,
    piiType,
    confidence: foundBothWays ? 0.95 : typeFromName ? 0.8 : 0.7,
    detectionMethod: foundBothWays ? 'both' : typeFromName ? 'column_name' : 'value_pattern',
    sampleMatches: samples,
    recommendation: RECOMMENDATION_MAP[piiType],
  };
}

function scanColumnNames(headers: string[]): PiiMatch[] {
  const people = findPeople(headers);
  if (people.length === 0) return [];
  return [{
    columnIndex: COLUMN_NAMES, columnName: 'Names of the columns', piiType: 'NAME', confidence: 0.7,
    detectionMethod: 'column_name', sampleMatches: people.slice(0, MAX_SAMPLES), recommendation: 'replace',
  }];
}

/**
 * Looks for personal data (PII, "personally identifiable information") in a table.
 * It checks the name of every column and then the values in all rows.
 */
export function detectPii(headers: string[], rows: unknown[][]): PiiScanResult {
  const startTime = performance.now();
  const names = headers.map(splitColumnName);
  const topic = { isAboutPeople: isTableAboutPeople(names), isAboutGenes: names.some((name) => IS_ABOUT_GENES.test(name)) };
  const matches = [...scanColumnNames(headers), ...headers.flatMap((header, index) => scanColumn(header, index, rows, topic) ?? [])];

  return {
    hasPii: matches.length > 0,
    matches,
    scannedColumns: headers.length,
    scannedRows: rows.length,
    scanDurationMs: performance.now() - startTime,
  };
}
