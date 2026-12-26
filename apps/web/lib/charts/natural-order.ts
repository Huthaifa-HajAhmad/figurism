import { toWords } from '../templates/column-words';

export interface NaturalOrder {
  order: string[];
  /** The group that the others are compared with. It stands first. */
  control: string | null;
  /** True when the other names follow their amount, time or stage, and not only the table. */
  isSorted: boolean;
}

/** One name as a list of numbers that can be compared, and the kind of thing that it counts. */
interface Rank {
  kind: string;
  numbers: number[];
}

const CONTROL_NAMES = /^(control|controls|ctrl|ctl|vehicle|veh|placebo|untreated|mock|sham|wildtype|wild type|wt|scramble|scrambled|dmso|pbs|saline|baseline|naive|healthy|no treatment|non treated|not treated)$/;
/** Words that can stand beside the name of a control and change nothing. */
const FILLERS = /^(group|arm|cells?|mice|mouse|animals?|only|alone|negative)$/;
/** Treated with something that has no effect. "WT treated" got the drug, so it is no control. */
const EMPTY_TREATMENT = /^(vehicle|veh|placebo|mock|sham|dmso|pbs|saline) treated$/;
/** "Control +", "WT Δ" and "p53 -/-" say more than their words. */
const HAS_MORE = /[^\x20-\x7e]|[+/]/;

const isControl = (name: string) => {
  // "Naïve" is "naive".
  const plain = name.normalize('NFD').replace(/\p{M}/gu, '');
  if (HAS_MORE.test(plain)) return false;
  const words = toWords(plain);
  return [words, words.filter((word) => !FILLERS.test(word))].map((list) => list.join(' ')).some((name) => EMPTY_TREATMENT.test(name) || CONTROL_NAMES.test(name));
};

type Unit = [kind: string, size: number];
const MASS = { pg: 1e-12, ng: 1e-9, µg: 1e-6, ug: 1e-6, mcg: 1e-6, mg: 1e-3, g: 1, kg: 1e3 };
const MOLAR = { pM: 1e-12, nM: 1e-9, µM: 1e-6, uM: 1e-6, mM: 1e-3, M: 1 };
/** In hours. A month and a year are only sorted, so their exact length does not matter. */
const TIME = {
  ms: 1 / 3.6e6, s: 1 / 3600, sec: 1 / 3600, second: 1 / 3600, min: 1 / 60, minute: 1 / 60, h: 1, hr: 1, hour: 1, d: 24, day: 24,
  wk: 168, week: 168, mo: 730, month: 730, yr: 8766, y: 8766, year: 8766,
};
const VOLUME = { nL: 1e-9, µL: 1e-6, uL: 1e-6, µl: 1e-6, ul: 1e-6, mL: 1e-3, ml: 1e-3, L: 1 };
const LENGTH = { nm: 1e-9, µm: 1e-6, um: 1e-6, mm: 1e-3, cm: 1e-2, m: 1 };
const unitsOf = (kind: string, sizes: Record<string, number>) => Object.entries(sizes).map(([unit, size]): [string, Unit] => [unit, [kind, size]]);
const UNITS = new Map([...unitsOf('mass', MASS), ...unitsOf('molar', MOLAR), ...unitsOf('time', TIME), ...unitsOf('volume', VOLUME), ...unitsOf('length', LENGTH), ['%', ['percent', 1]] as [string, Unit], ['Gy', ['gray', 1]] as [string, Unit]]);

/** One letter counts only as it is written: the "D" in "Clone 2D" is no day. */
const findUnit = (word: string) => UNITS.get(word) ?? (word.length > 1 ? UNITS.get(word.toLowerCase().replace(/s$/, '')) : undefined);

/** Words before a number that say that the numbers have an order. "CD4" and "CD8" are only names. */
const COUNTED = /^(day|week|month|year|hour|visit|stage|grade|phase|dose|level|score|age|aged|cycle|passage|time|timepoint)$/i;
/** "D7", "W4" and "T0", but not "H3K27". */
const SHORT_TIME = /^[dwt]#$/i;

/** A minus after a letter or a number is a hyphen, as in "40-59" and "40 - 59". */
const NUMBER = /(?:(?<![\p{L}\d)%]|[\d)%] )-)?\d+(?:\.\d+)?(?:[eE][+-]?\d+(?!\d))?/gu;

/** A number without a sign, also as "1e6". */
const AMOUNT = '\\d+(?:\\.\\d+)?(?:[eE][+-]?\\d+)?';

/** Gives both ends of a range the unit: "6-12 months" is "6 months-12 months". "<18" and "60+" are ranges with an open end. */
const writeRange = (text: string) => text
  .replace(/^(<=?|≤)\s*(?=\d)/, '0-')
  .replace(new RegExp(`^(?:>=?|≥)\\s*(${AMOUNT})|^(${AMOUNT})\\s*\\+`), '$1$2-1e9')
  // The "e" of "1e9" is no unit.
  .replace(new RegExp(`^(${AMOUNT})\\s*[-–]\\s*(${AMOUNT})\\s*(?![eE][+-]?\\d)([\\p{L}µ%]+)`, 'u'), '$1 $3-$2 $3');

/** The plus in "Day +14" and "+14 days" is a sign. In "Drug +5 mg" it says that something was added. */
const PLUS_SIGN = /(?<=\b(?:minute|hour|day|week|month|year|time|timepoint)s?\s*)\+(?=\d)|^\+(?=[\d.]+\s*(?:ms|s|sec|second|min|minute|h|hr|hour|d|day|wk|week|mo|month|yr|y|year)s?\b)/gi;

/** "1,5" can be one and a half or fifteen hundred with a mistake, and "5 mg/1 g" has two amounts. */
const IS_UNCLEAR = /\d,\d|\/\s*\d/;

/** "10 mg/kg" and "Day 7". Everything beside the numbers and their units is the kind, so that only equal things are compared. */
function readAmount(name: string): Rank | null {
  if (IS_UNCLEAR.test(name)) return null;
  const text = writeRange(name.trim().replace(/μ/g, 'µ').replace(PLUS_SIGN, ''));
  const numbers: number[] = [];
  let hasUnit = false;
  const kind = text.replace(new RegExp(`(${NUMBER.source})(?:\\s*([\\p{L}µ%]+)(?![\\p{L}\\d]))?`, 'gu'), (_, number: string, word?: string) => {
    const unit = word === undefined ? undefined : findUnit(word);
    hasUnit ||= unit !== undefined;
    numbers.push(Number(number) * (unit?.[1] ?? 1));
    return unit ? `#${unit[0]}` : `#${word ?? ''}`;
  });
  const isCounted = SHORT_TIME.test(kind) || kind.split(/[^\p{L}]+/u).some((word) => COUNTED.test(word));
  const isPlain = /^[#\s–-]+$/.test(kind);
  return numbers.length > 0 && (hasUnit || isCounted || isPlain) ? { kind: kind.replace(/\s+/g, '').toLowerCase(), numbers } : null;
}

const ROMAN = ['0', 'I', 'II', 'III', 'IV', 'V', 'VI'];

/** "Stage IIB". "Type II" is another kind and not a later step, so it has no order. */
function readStage(name: string): Rank | null {
  const [, prefix = '', step = '', letter = '', digit = ''] = /^(?:(stage|grade|phase|(?:nyha )?class|nyha)\s+)?(0|I{1,3}|IV|VI?)(?:([A-C])(\d?))?$/i.exec(name.trim()) ?? [];
  // "IA" alone can also be a way to give a drug.
  if (!step || step !== step.toUpperCase() || (letter && !prefix)) return null;
  return { kind: `stage ${prefix.toLowerCase()}`, numbers: [ROMAN.indexOf(step), letter ? letter.toUpperCase().charCodeAt(0) : 0, Number(digit)] };
}

/** Two bare letters such as "V" and "I" can also be amino acids. */
function readStages(names: string[]): (Rank | null)[] {
  const ranks = names.map(readStage);
  return names.length < 3 && ranks.some((rank) => rank?.kind === 'stage ') ? [null] : ranks;
}

/** Words with a fixed order. Each entry holds words for the same step. */
const SCALES = [
  ['none|absent', 'very low|minimal', 'low|mild', 'medium|moderate|intermediate|mid', 'high|severe', 'very high|very severe'],
  ['before|pre|baseline', 'during', 'after|post', 'followup|follow up'],
].map((steps) => steps.map((step) => new RegExp(`^(${step})$`)));

/** "low risk" and "high risk" share a word that says nothing about their order. */
function readSteps(names: string[]): (Rank | null)[] {
  const lists = names.map(toWords);
  const shared = new Set(lists[0]?.filter((word) => lists.every((list) => list.includes(word))));
  return lists.map((list) => {
    const text = list.filter((word) => !shared.has(word)).join(' ');
    const found = SCALES.map((steps) => steps.findIndex((step) => step.test(text)));
    const scale = found.findIndex((step) => step >= 0);
    return scale < 0 ? null : { kind: `scale ${scale}`, numbers: [found[scale]] };
  });
}

function compareRanks({ numbers: a }: Rank, { numbers: b }: Rank): number {
  const place = a.findIndex((number, i) => number !== b[i]);
  return place < 0 ? 0 : a[place] - (b[place] ?? 0);
}

/** Sorts names that all count the same kind of thing. null when they do not. */
function sortNames(names: string[]): string[] | null {
  if (names.length < 2) return null;
  for (const ranks of [names.map(readAmount), readStages(names), readSteps(names)]) {
    if (!ranks.every((rank) => rank !== null && rank.kind === ranks[0]?.kind)) continue;
    const byName = new Map(names.map((name, i) => [name, ranks[i]!]));
    return [...names].sort((a, b) => compareRanks(byName.get(a)!, byName.get(b)!));
  }
  return null;
}

/** More names than this are no groups that somebody puts in order, and reading them takes time. */
const MOST_NAMES = 100;

/**
 * The order that readers expect: the control first, and then doses, stages and points in time from the first to the last.
 * null when the names do not say it. Two possible controls say nothing, because only the user knows which one the study compares with.
 */
export function findNaturalOrder(names: string[]): NaturalOrder | null {
  if (names.length > MOST_NAMES) return null;
  const all = sortNames(names);
  if (all) return { order: all, control: null, isSorted: true };
  const controls = names.filter(isControl);
  if (controls.length !== 1 || names.length < 2) return null;
  const others = names.filter((name) => name !== controls[0]);
  const sorted = sortNames(others);
  return { order: [controls[0], ...(sorted ?? others)], control: controls[0], isSorted: sorted !== null };
}
