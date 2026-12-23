import type { PedigreeNode } from './types';

/** Reads the sex of a person. Files use words, letters, or 1 = male and 2 = female (PLINK .ped files). */
export function readSex(value: unknown): PedigreeNode['type'] {
  const text = String(value ?? '').trim().toLowerCase();
  if (text.includes('female') || text === '2' || text === 'f') return 'female';
  if (text.includes('male') || text === '1' || text === 'm') return 'male';
  if (text.includes('preg')) return 'pregnancy';
  if (text.includes('sab') || text.includes('abort')) return 'sab';
  return 'unknown';
}

/** Reads a yes/no cell. In JavaScript, Boolean("no") is true, because every text with letters counts as true. */
export function readYesNo(value: unknown): boolean {
  return /^(true|yes|y|1|x)$/i.test(String(value ?? '').trim());
}

/**
 * Reads the disease status of a whole column. The number 1 has two meanings: "affected" in 0/1 columns,
 * and "not affected" in 1/2 columns (PLINK .ped files). A 2 anywhere in the column shows which one it is.
 */
export function readAffectedColumn(values: unknown[]): boolean[] {
  const texts = values.map((value) => String(value ?? '').trim().toLowerCase());
  const affectedNumber = texts.includes('2') ? '2' : '1';
  return texts.map((text) => text === affectedNumber || /^(true|yes|y|affected|case)$/.test(text));
}
