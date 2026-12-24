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
  vol: 'volume', conc: 'concentration', temp: 'temperature', avg: 'average',
};

/** Splits "tumor_volume" and "log2FoldChange", but not "HbA1c". */
const splitName = (name: string) => name.replace(/([a-z]{2}|[a-z]\d+)(?=[A-Z][a-z]{2})/g, '$1_').split(/[_\s]+/).filter(Boolean);

/** The unit at the end of a name, and the words before it. */
function takeUnit(parts: string[]): { words: string[]; unit?: string } {
  const last = parts.at(-1)!;
  const hasPer = parts.at(-2) === 'per';
  const amount = parts.at(hasPer ? -3 : -2);
  if (amount && Object.hasOwn(PER, last) && Object.hasOwn(UNITS, amount)) {
    return { words: parts.slice(0, hasPer ? -3 : -2), unit: `${UNITS[amount]}/${PER[last]}` };
  }
  // "cells_per_ml" counts something that is no unit, so all of it stays a name.
  if (hasPer && Object.hasOwn(PER, last)) return { words: parts };
  const units = { ...UNITS, ...SHORT_UNITS.find(({ after }) => after.test(parts.at(-2) ?? ''))?.units };
  return Object.hasOwn(units, last) ? { words: parts.slice(0, -1), unit: units[last] } : { words: parts };
}

/** One word for a reader. null for a short form that the app does not know. */
function readWord(word: string, i: number, words: string[]): string | null {
  const known = KNOWN[word.toLowerCase()];
  if (known) return known;
  // Minutes or a minimum.
  if (word.toLowerCase() === 'min') return null;
  if (words[i - 1] === 'per' && Object.hasOwn(PER, word)) return PER[word];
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
  const { words, unit } = takeUnit(parts);
  const readable = words.map(readWord);
  if (readable.length === 0 || readable.includes(null)) return null;
  const [first, ...others] = readable as string[];
  // "mRNA" keeps its small letter at the start.
  const start = /[A-Z]/.test(first) ? first : first.charAt(0).toUpperCase() + first.slice(1);
  const text = [start, ...others].join(' ');
  if (unit) return `${text} (${unit})`;
  return text === column ? null : text;
}
