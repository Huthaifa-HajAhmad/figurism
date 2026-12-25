import { entryOf } from './name-order';

/** Units as they stand in a column name, and as a journal writes them. "nM" and "nm" are different units, so the case counts. */
const UNITS: Record<string, string> = {
  mm: 'mm', cm: 'cm', um: 'µm', nm: 'nm', mm2: 'mm²', cm2: 'cm²', um2: 'µm²', mm3: 'mm³', cm3: 'cm³',
  pg: 'pg', ng: 'ng', ug: 'µg', mg: 'mg', kg: 'kg', ml: 'mL', mL: 'mL', ul: 'µL', uL: 'µL',
  pM: 'pM', nM: 'nM', uM: 'µM', mM: 'mM', pmol: 'pmol', nmol: 'nmol', umol: 'µmol', mmol: 'mmol', kDa: 'kDa', kda: 'kDa', mmhg: 'mmHg', mmHg: 'mmHg', bpm: 'bpm',
  percent: '%', pct: '%', celsius: '°C',
  sec: 's', seconds: 's', minutes: 'min', hours: 'h', hrs: 'h', days: 'days', weeks: 'weeks', months: 'months', years: 'years', yrs: 'years',
};
/** What an amount can be divided by, as in "mg_dl". */
const PER: Record<string, string> = { kg: 'kg', ml: 'mL', mL: 'mL', dl: 'dL', dL: 'dL', l: 'L', L: 'L', min: 'min', h: 'h', day: 'day' };
/** Short forms that are a unit only after some words: "heart_rate_min" is a minimum, and "protein_s" a protein. */
const SHORT_UNITS: { after: RegExp; units: Record<string, string> }[] = [
  { after: /^(time|duration)$/i, units: { s: 's', min: 'min', h: 'h', d: 'days' } },
  { after: /^(weight|mass)$/i, units: { g: 'g' } },
];

const KNOWN: Record<string, string> = {
  bmi: 'BMI', dna: 'DNA', rna: 'RNA', mrna: 'mRNA', crp: 'CRP', ldl: 'LDL', hdl: 'HDL', log2: 'log2', log10: 'log10',
  expr: 'expression', pval: 'p-value', padj: 'adjusted p-value',
  vol: 'volume', conc: 'concentration', temp: 'temperature', avg: 'average',
};

/** Short forms with more than one meaning: "num" can be a number or a count. */
const UNCLEAR = /^(num|val|vals|qval)$/i;
/** "cells_ml" are cells in each mL, and not an amount of mL. */
const COUNTED = /^(cells?|copies|copy|counts?|cfu|pfu|reads|events|load)$/i;
const VOLUMES = ['mL', 'µL', 'mm³', 'cm³'];

/** Splits "tumor_volume" and "log2FoldChange", but not "HbA1c". */
const splitName = (name: string) => name.replace(/[µμ]/g, 'u').replace(/([a-z]{2}|[a-z]\d+)(?=[A-Z][a-z]{2})/g, '$1_').split(/[_\s]+/).filter(Boolean);

/** "Days" in "survivalDays" is a word. "MG" and "Kg" are units that nobody writes like this, so the app leaves them to the user. */
const isMiswritten = (word: string) => !Object.hasOwn(UNITS, word) && Object.hasOwn(UNITS, word.toLowerCase()) && !/^[A-Z][a-z]{3,}$/.test(word);

/** Drops the "in" of "dose_in_mg". null when the unit belongs to the words, as in "number_of_days" and "cells_ml". */
function separateUnit(words: string[], unit: string): { words: string[]; unit: string } | null {
  const last = words.at(-1) ?? '';
  if (/^in$/i.test(last)) return { words: words.slice(0, -1), unit };
  return /^(of|at|by|to|on|per)$/i.test(last) || (COUNTED.test(last) && VOLUMES.includes(unit)) ? null : { words, unit };
}

/** The unit at the end of a name, and the words before it. null when it is not clear what the unit means. */
function takeUnit(parts: string[]): { words: string[]; unit?: string } | null {
  const last = parts.at(-1)!;
  if (isMiswritten(last)) return null;
  const hasPer = parts.at(-2) === 'per';
  const amount = parts.at(hasPer ? -3 : -2);
  // "age_years_min" is a minimum. Only "per" makes it a minute.
  if (amount && Object.hasOwn(PER, last) && Object.hasOwn(UNITS, amount) && (hasPer || last !== 'min')) {
    return separateUnit(parts.slice(0, hasPer ? -3 : -2), `${UNITS[amount]}/${PER[last]}`);
  }
  // "cells_per_ml" counts something that is no unit, so all of it stays a name.
  if (hasPer && (Object.hasOwn(PER, last) || Object.hasOwn(UNITS, last))) return { words: parts };
  const units = { ...UNITS, ...SHORT_UNITS.find(({ after }) => after.test(parts.at(-2) ?? ''))?.units };
  return Object.hasOwn(units, last) ? separateUnit(parts.slice(0, -1), units[last]) : { words: parts };
}

/** One word for a reader. null for a short form that the app does not know. */
function readWord(word: string, i: number, words: string[]): string | null {
  const known = entryOf(KNOWN, word.toLowerCase());
  if (known) return known;
  const unit = words[i - 1] === 'per' ? entryOf(PER, word) ?? entryOf(UNITS, word) : undefined;
  if (unit) return unit;
  // Minutes or a minimum.
  if (word.toLowerCase() === 'min' || UNCLEAR.test(word)) return null;
  // Words that the split could not separate, as in "WeightKg".
  if (/[a-z]{3}[A-Z]/.test(word)) return null;
  // "HbA1c" and "mRNA" are written with care, so they stay.
  if (/^[A-Za-z\d]*[a-z\d][A-Z]/.test(word) || (/^[A-Z\d]{2,}$/.test(word) && /[A-Z]/.test(word))) return word;
  return /^[A-Z]?[a-z]+$/.test(word) && /[aeiouy]/i.test(word) && (word.length > 2 || /^(of|in|to|at|by|on|per)$/i.test(word)) ? word.toLowerCase() : null;
}

/**
 * Writes "tumor_volume_mm3" as "Tumor volume (mm³)". null when a part is not clear, because a wrong word is worse than none.
 * It is only a suggestion: a column can also have a wrong name.
 */
export function readableAxisName(column: string): string | null {
  const parts = splitName(column);
  // In a name with only large letters, a word and a short form look the same.
  if (parts.length === 0 || column === column.toUpperCase()) return null;
  const found = takeUnit(parts);
  if (!found) return null;
  const { words, unit } = found;
  const readable = words.map(readWord);
  if (readable.length === 0 || readable.includes(null)) return null;
  const [first, ...others] = readable as string[];
  // "mRNA" keeps its small letter at the start.
  const start = /[A-Z]/.test(first) ? first : first.charAt(0).toUpperCase() + first.slice(1);
  const text = [start, ...others].join(' ');
  if (unit) return `${text} (${unit})`;
  return text === column ? null : text;
}
