import { PERSON_NAME } from './patterns';

/** The column number of findings that are in the names of the columns, and not in the cells. */
export const COLUMN_NAMES = -2;

/** Common first names from many countries, to tell "jane doe" from "cell cycle". The list only needs to know some names of a column. */
const FIRST_NAMES = new Set(
  (
    'adam ahmed ahmad aisha albert alejandro alex alexander ali alice amina amy ana andrea andreas andrew angela anita ann anna anne ' +
    'anthony antonio ben benjamin bernd brian carlos carol caroline catherine charles charlotte chen chris christian christina ' +
    'christine christopher claudia daniel david deborah diego dmitri donald edward elena elizabeth emily emma eric fatima felix ' +
    'fernando francesca francisco frank fatma gabriel george giulia giovanni hannah hans hassan heather helen helena henry hiroshi ' +
    'hussein ibrahim ines ingrid irina isabel ivan jack jacob james jan jane jean jennifer jessica jim joan johan john jonas jorge ' +
    'jose joseph juan julia julie jürgen karen karin katarzyna kate katharina keiko kenji kevin khalid kim klaus laura layla lars ' +
    'lena leon liam linda lisa liu louis lucas lucia luis luke maria marie marco margaret mariam mark markus marta martin mary ' +
    'matthew matthias mehmet mei michael michelle miguel mohamed mohammad mohammed monika muhammad mustafa nancy natalia nicole ' +
    'nikolai noah nora nour olga oliver olivia omar pablo patricia patrick paul paula pavel pedro peter petra philip pierre piotr ' +
    'priya rachel rahul ravi rebecca richard robert roberto rosa ryan samuel sandra sarah sara sebastian sergei sofia sophie stefan ' +
    'stephanie stephen steven susan susanne svetlana tariq thomas tim timothy tom ulrike ursula valentina victor walter wei william ' +
    'wolfgang yan yuki yusuf zainab zhang'
  ).split(' ')
);

/** Words of letters only, such as "ann", "doe, jane" or "anna-lena o'brien". Codes such as "BRCA1" contain digits. */
const WORDS = /^\p{L}[\p{L}'’.-]*(?:,? \p{L}[\p{L}'’.-]*){0,3}$/u;
const wordsOf = (text: string) => text.toLowerCase().split(/[,\s]+/);
const shareOf = (texts: string[], fits: (text: string) => boolean) => texts.filter(fits).length / texts.length;

/**
 * Words of an experiment. "Jan Baseline", "Kim WT" and "Mark Intensity" are no people, although they begin with a first name.
 * Words that are also names, such as "Day" and "Gene", are left out, because a name that is not found stays in the table.
 */
const EXPERIMENT_WORDS = new RegExp(
  '\\b(baseline|follow-?up|visit|control|treated|untreated|treatment|placebo|vehicle|drug|wt|ko|wild|mutant|low|high|mean|median|' +
  '(intensity|area|size|count|score|level|cohort|study|group|cell|tumou?r|dose|batch|sample|signal|value|rate|ratio|time|week|month|year|' +
  'expression|protein|fold|change|symbol|volume|weight|height|length|stage|grade|type|status|outcome|response|survival|peak|marker|index)s?)\\b',
  'i'
);

/** True for a full name such as "jane doe", with one of the common first names. */
const hasFirstName = (text: string) =>
  WORDS.test(text) && wordsOf(text).length > 1 && wordsOf(text).some((word) => FIRST_NAMES.has(word)) && !EXPERIMENT_WORDS.test(text);

/** A column with one of these names says that every row is a person. */
const ABOUT_PEOPLE = /\b(age|sex|gender|dob|birth\w*|patient|subject|participant)\b/i;
export const isTableAboutPeople = (columnNames: string[]) => columnNames.some((name) => ABOUT_PEOPLE.test(name));

/**
 * Finds names of people that are not written with capital letters. The column as a whole decides, because one cell such as
 * "max" says nothing. Values that repeat a lot, such as "control", are people only when they contain common first names.
 */
export function holdsPersonNames(texts: string[], isAboutPeople: boolean): boolean {
  if (texts.length === 0 || shareOf(texts, (text) => WORDS.test(text)) < 0.8) return false;
  const different = [...new Set(texts)];
  if (isAboutPeople && different.length > texts.length / 2) return true;
  return shareOf(different, hasFirstName) >= 0.3;
}

/** True when at least half of the different texts are full names. This is clear in any column, so its name does not matter. */
export function holdsManyPeople(texts: string[]): boolean {
  const different = [...new Set(texts)];
  return different.length > 1 && shareOf(different, hasFirstName) >= 0.5;
}

const E_MAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * The column names that are people, for example in a table with one column for each patient.
 * One name can be an accident, such as "Mark Intensity". Next to clear names, other names with capital letters count too.
 */
export function findPeople(columnNames: string[]): string[] {
  // A repeated name gets a number when the file is read, such as "Jane Doe_1".
  const textOf = (name: string) => name.replace(/_\d+$/, '').replace(/_+/g, ' ').trim();
  const isPossible = (text: string) => hasFirstName(text) || (PERSON_NAME.test(text) && !EXPERIMENT_WORDS.test(text));
  const possible = [...new Set(columnNames.map(textOf))].filter(isPossible);
  const clear = possible.filter(hasFirstName);
  const people = clear.length > 1 && clear.length >= possible.length / 2 ? possible : [];
  return columnNames.filter((name) => people.includes(textOf(name)) || E_MAIL.test(textOf(name)));
}
