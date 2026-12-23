import type { PiiType } from './types';

/**
 * Column names that announce personal data. They are tested against a simplified name in which
 * "patientDob" and "patient_dob" both read "patient dob" (see splitColumnName).
 * The first type that fits wins.
 */
export const COLUMN_NAME_PATTERNS: [PiiType, RegExp][] = [
  ['NAME', /\b(patient|first|last|full|family|given|sur|subject|participant) ?name\b/i],
  ['DATE_OF_BIRTH', /\b(dob|date of birth|birth ?date|birthday)\b/i],
  ['MEDICAL_RECORD_NUMBER', /\b(mrn|medical record|chart (number|no|id)|hospital id|patient id)\b/i],
  ['EMAIL', /\be ?mail\b/i],
  ['PHONE', /\b(phone|telephone|tel|mobile|cellphone|contact number)\b/i],
  // Short words such as "state" are too common in science ("disease state") to match inside a name.
  ['ADDRESS', /\b(address|street|postal code|postcode|zip code)\b|^(city|state|zip|postal|addr)$/i],
  ['SSN', /\b(ssn|social security)\b/i],
  ['NATIONAL_ID', /\b(national id|tax id|nin)\b/i],
  ['FREE_TEXT', /\b(notes?|comments?|narrative|free text)\b|^(description|remarks)$/i],
];

const DATE = /^(?:(?:19|20)\d\d[-/.](?:0?[1-9]|1[0-2])[-/.](?:0?[1-9]|[12]\d|3[01])|(?:0?[1-9]|[12]\d|3[01])[-/.](?:0?[1-9]|[12]\d|3[01])[-/.](?:19|20)\d\d)(?:[T ].*)?$/;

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
  ['MEDICAL_RECORD_NUMBER', /^MRN[-: ]?\d{4,10}$/i],
  ['ADDRESS', /^\d+\s+[A-Za-z\s]+(?:St|Street|Ave|Avenue|Rd|Road|Blvd|Boulevard|Ln|Lane)\b/i],
  ['DATE', DATE],
  // At least six words and 40 characters. DNA sequences are long too, but they have no spaces.
  ['FREE_TEXT', /^(?=(?:\S+\s+){5})[\s\S]{40,}$/],
];

/** Two or more capitalized words, such as "Jane Doe" or "José Álvarez". */
export const PERSON_NAME = /^\p{Lu}[\p{L}.'’-]*(?:,? \p{Lu}[\p{L}.'’-]*)+$/u;

/** Columns in which capitalized words are probably people, and not "Autosomal Dominant". */
export const MAY_HOLD_PERSON_NAMES = /\b(name|label|patient|subject|participant|proband|relative|contact|physician|clinician)\b/i;
export const NAMES_SOMETHING_ELSE = /\b(gene|variant|disease|condition|drug|compound|pathway|species|cell|tissue|protein|sample|file)\b/i;
