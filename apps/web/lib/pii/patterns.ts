import type { PiiType } from './types';

/**
 * Column names that announce personal data. They are tested against a simplified name in which
 * "patientDob" and "patient_dob" both read "patient dob" (see splitColumnName).
 * The first type that fits wins.
 */
export const COLUMN_NAME_PATTERNS: [PiiType, RegExp][] = [
  ['NAME', /\b(patient|first|last|full|family|given|sur|subject|participant) ?name\b/i],
  ['DATE_OF_BIRTH', /\b(dob|d o b|date of birth|birth ?date|birthday)\b|^born( on)?$/i],
  ['MEDICAL_RECORD_NUMBER', /\b(mrn|medical record|chart (number|no|id)|hospital id|patient id)\b/i],
  ['EMAIL', /\be ?mail\b/i],
  ['PHONE', /\b(phone|telephone|tel|mobile|cellphone|contact number)\b/i],
  // Short words such as "state" are too common in science ("disease state") to match inside a name.
  ['ADDRESS', /\b(address|street|postal code|postcode|zip code)\b|^(city|state|zip|postal|addr)$/i],
  ['SSN', /\b(ssn|social security)\b/i],
  ['NATIONAL_ID', /\b(national id|tax id|nin)\b/i],
  ['FREE_TEXT', /\b(notes?|comments?|narrative|free text)\b|^remarks$/i],
];

const DATE = /^(?:(?:19|20)\d\d[-/.](?:0?[1-9]|1[0-2])[-/.](?:0?[1-9]|[12]\d|3[01])|(?:0?[1-9]|[12]\d|3[01])[-/.](?:0?[1-9]|[12]\d|3[01])[-/.](?:19|20)\d\d)(?:[T ].*)?$/;

/** "Dr. Lee" is a person in any column. After a title without a point, the name must start with a capital letter. */
const TITLED_NAME = /^(?:Dr|Prof|Mr|Mrs|Ms|Miss) \p{Lu}[\p{L}.,'’ -]*$/u;
const TITLED_NAME_WITH_POINT = /^(?:dr|prof|mr|mrs|ms)\. ?\p{L}[\p{L}.,'’ -]*$/iu;

/** Column names that announce a date, and events that such columns are often named after. */
export const ANNOUNCES_DATE = /\b(dates?|dod)\b/i;
export const NAMES_DATED_EVENT = /\b(death|died|deceased|diagnosis|diagnosed|onset|admitted|admission|discharged?|visit|enrolled|enrollment|recruited|collected|collection|sampled)$/i;

/** Only whole names and their short forms: "Marfan 19" is no date. */
const MONTH =
  '(?:jan(?:uary?)?|feb(?:ruary?)?|mar(?:ch)?|apr(?:il)?|may|jun[ei]?|jul[iy]?|aug(?:ust)?|sep(?:t(?:ember)?)?|o[ck]t(?:ober)?|nov(?:ember)?|de[cz](?:ember)?)';
/** Dates that are too short or too unusual to be recognised in any column: 12.3.98, 3/2019, 2019-03, 28 Feb 2019 and March 2019. */
export const LOOSE_DATE = new RegExp(
  `^(?:\\d{1,2}[-/.]\\d{1,2}[-/.]\\d{2}(?:\\d{2})?|(?:0?[1-9]|1[0-2])[-/.](?:19|20)\\d\\d|(?:19|20)\\d\\d[-/.](?:0?[1-9]|1[0-2])|(?:\\d{1,2}[-. ]+)?${MONTH}[-., ]+(?:\\d{1,2},? )?(?:\\d{4}|\\d{2}))$`,
  'i'
);
/** Excel stores a date as the number of days since 1900. These are the years from 1954 to 2064. */
export const EXCEL_DATE = /^[2-5]\d{4}$/;

/**
 * Cell values that are personal data in any column. One matching cell is enough.
 * Plain numbers and single codes are left out on purpose: genomic positions, read counts and
 * rs numbers look exactly like record numbers, and a wrong match would empty a real data column.
 */
export const VALUE_PATTERNS: [PiiType, RegExp][] = [
  ['EMAIL', /^[^\s@]+@[^\s@]+\.[^\s@]+$/],
  ['SSN', /^(?!666|000|9\d{2})\d{3}-(?!00)\d{2}-(?!0{4})\d{4}$/],
  // A phone number needs a "+", brackets or separators. Ten plain digits can be a measurement.
  ['PHONE', /^(?:\+\d{1,3}[-.\s]?\(?\d{1,4}\)?(?:[-.\s]?\d{2,4}){2,4}|\(\d{3}\)\s?\d{3}[-.\s]\d{4}|\d{3}[-.\s]\d{3}[-.\s]\d{4})$/],
  // Without a country code, such as "030 12345678". Dates such as "01 02 2020" and lists such as "01 02 03 04" also start with a zero.
  ['PHONE', /^0\d{1,5}[ /](?!\d\d (?:\d\d){1,2}(?: \d+)?$)(?=(?:\D*\d){6,10}$)[\d ]+$/],
  ['PHONE', /^\(0\d{1,5}\) ?\d(?:[ -]?\d){4,9}$/],
  // With "-", only long numbers count: dates and the numbers of samples are shorter.
  ['PHONE', /^(?=(?:\D*\d){10,12}$)0\d{1,5}(?:-\d{3,8}){1,3}$/],
  ['MEDICAL_RECORD_NUMBER', /^MRN[-: ]?\d{4,10}$/i],
  ['ADDRESS', /^\d+[a-z]?\s+[\p{L}\s.'-]+\s(?:St|Street|Ave|Avenue|Rd|Road|Blvd|Boulevard)(?!\p{L})/iu],
  // These short words are also usual in science, so they need capital letters and must stand at the end.
  ['ADDRESS', /^\d+[A-Za-z]?(?:\s\p{Lu}[\p{L}.'-]*)+\s(?:Dr|Drive|Ct|Court|Way|Pl|Place|Ln|Lane)\.?(?:,|$|\s(?:Apt|Suite|Unit)\b)/u],
  // In many countries, the number comes after the street.
  ['ADDRESS', /^\p{L}[\p{L}.' -]*(?:straße|strasse|str\.|weg|platz|gasse|allee)\s*\d+\s?[a-z]?(?:,|$)/iu],
  ['ADDRESS', /^\p{Lu}[\p{L}.' -]*(?:straße|strasse|str\.)\s*\d+\s?[a-z]?\s\p{Lu}/u],
  ['ADDRESS', /^(?:rue|avenue|boulevard|piazza|calle|avenida|plaza)\s\p{L}[\p{L}' -]*,?\s\d+/iu],
  // "via oral 10 mg" tells how a drug was given.
  ['ADDRESS', /^Via\s\p{L}[\p{L}' -]*,?\s\d+\s?[a-z]?(?:,|$)/u],
  ['DATE', DATE],
  ['NAME', TITLED_NAME],
  ['NAME', TITLED_NAME_WITH_POINT],
  // At least six words and 40 characters. DNA sequences are long too, but they have no spaces.
  ['FREE_TEXT', /^(?=(?:\S+\s+){5})[\s\S]{40,}$/],
];

/** Small words that belong to a family name, such as "van der Berg". */
const NAME_PARTICLES = '(?:(?:van|von|de|del|della|der|den|la|le|du|da|di|dos|ter|ten|zu|bin|ibn|al|el) )*';
/** Two or more capitalized words, such as "Jane Doe", "José Álvarez" or "de Vries, Anna". */
export const PERSON_NAME = new RegExp(`^${NAME_PARTICLES}\\p{Lu}[\\p{L}.'’-]*(?:,? ${NAME_PARTICLES}\\p{Lu}[\\p{L}.'’-]*)+$`, 'u');

/** Columns in which capitalized words are probably people, and not "Autosomal Dominant". */
export const MAY_HOLD_PERSON_NAMES = /\b(name|label|patient|subject|participant|proband|relative|father|mother|spouse|partner|contact|physician|clinician|doctor|surgeon|nurse|examiner)\b/i;
/** Columns in which names in small letters are expected too. Any other word in the column name, as in "file name", means something else. */
export const IS_NAME_COLUMN = /^names?$|\b(physician|clinician|doctor|surgeon|nurse|examiner)( name)?$/i;
export const NAMES_SOMETHING_ELSE = /\b(gene|variant|disease|diagnosis|syndrome|phenotype|condition|drug|compound|pathway|species|cell|tissue|protein|sample|file)\b/i;

/** Columns that explain something. In a table about genes, long texts there are names of pathways. */
export const HOLDS_DESCRIPTIONS = /\b(description|pathway|term|gene set|go|kegg|reactome)\b/i;
export const IS_ABOUT_GENES = /\b(genes?|pathway|term|go|kegg|reactome|fdr|p ?adj(ust)?|q ?value)\b/i;
