import type { PiiType } from './types';

/**
 * Regular expressions for identifying PII columns by their header/name.
 */
export const COLUMN_NAME_PATTERNS: Record<PiiType, RegExp[]> = {
  NAME: [/\b(patient.?name|first.?name|last.?name|full.?name|subject.?name|participant.?name)\b/i],
  DATE_OF_BIRTH: [/\b(dob|date.?of.?birth|birth.?date|birthday)\b/i],
  MEDICAL_RECORD_NUMBER: [/\b(mrn|medical.?record|chart.?(number|no|id)|hospital.?id|patient.?id)\b/i],
  EMAIL: [/\b(email|e.?mail|email.?address)\b/i],
  PHONE: [/\b(phone|telephone|tel|mobile|cell.?phone|contact.?number)\b/i],
  ADDRESS: [/\b(address|street|city|state|zip|postal|addr)\b/i],
  SSN: [/\b(ssn|social.?security|national.?id|tax.?id|nin)\b/i],
  NATIONAL_ID: [/\b(national.?id|tax.?id|nin)\b/i],
  FREE_TEXT: [/\b(notes?|comments?|clinical.?notes?|description|narrative|remarks|free.?text)\b/i],
};

/**
 * Regular expressions for identifying PII by scanning cell values.
 */
export const VALUE_PATTERNS: Record<PiiType, RegExp> = {
  // Relaxed NAME pattern as fallback; name detection heavily relies on column name heuristics
  NAME: /^[A-Z][a-z]+(?: [A-Z][a-z]+)+$/,
  
  // Matches various date formats (e.g., YYYY-MM-DD, MM/DD/YYYY)
  DATE_OF_BIRTH: /^(?:(?:19|20)\d\d[- /.](?:0[1-9]|1[012])[- /.](?:0[1-9]|[12][0-9]|3[01]))|(?:(?:0[1-9]|1[012])[- /.](?:0[1-9]|[12][0-9]|3[01])[- /.](?:19|20)\d\d)$/,
  
  // Alphanumeric patterns like MRN-XXXX, XXXX-XXXX
  MEDICAL_RECORD_NUMBER: /^(?:MRN[- ]?)?\d{4,10}$/i,
  
  // RFC-like email pattern
  EMAIL: /^[^\s@]+@[^\s@]+\.[^\s@]+$/i,
  
  // International phone formats (with +, parentheses, dashes, spaces)
  PHONE: /^(?:\+\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}$/,
  
  // Common address starts
  ADDRESS: /^\d+\s+[A-Za-z\s]+(?:St|Street|Ave|Avenue|Rd|Road|Blvd|Boulevard|Ln|Lane)\b/i,
  
  // xxx-xx-xxxx and similar patterns
  SSN: /^(?!666|000|9\d{2})\d{3}-(?!00)\d{2}-(?!0{4})\d{4}$/,
  
  // Generic fallback for national IDs
  NATIONAL_ID: /^[A-Z0-9]{8,12}$/i,
  
  // Simple heuristic for text blocks > 40 chars
  FREE_TEXT: /.{40,}/, 
};
