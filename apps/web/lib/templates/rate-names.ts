import { toWords } from './column-words';

const TIME_UNITS = 'minutes?|mins?|hours?|hrs?|h|days?|d|weeks?|wks?|months?|mo|years?|yrs?';
const TIME_UNIT = `(${TIME_UNITS})\\b`;
/** "5 mg/day", "10 mg per week" and "every 3 weeks" say how much or how often, and not when. "Visit 1 / 6 months" and "Baseline / Day 0" say when. */
const RATE = new RegExp(`/\\s*${TIME_UNIT}(?!\\s*[+-]?\\d)|\\b(per|a|an|each|every)\\b[\\s\\d.-]*(other\\s+)?${TIME_UNIT}`, 'i');

/** The part before the last slash with a time behind it, and this time. A name can go on behind it, as in "dose_mg/day_baseline". */
const SLASH_TIME = new RegExp(`^(.*)/\\s*(${TIME_UNITS})(?![a-z])(?!\\s*[+-]?\\d)`, 'i');
const DURATION = '(time|timepoints?|time points?|visit|duration|follow ?up|incubation|exposure)';
const IS_DURATION = new RegExp(`^(t|${DURATION})$`);
const HAS_DURATION = new RegExp(`\\b${DURATION}\\b`);

/** A slash means "per" in "visits/year" and "screen_time/day". In "Time/h", "Retention time/min" and "Duration/days" it stands between a name and its unit. */
function hasPerSlash(name: string): boolean {
  const [, before, unit] = SLASH_TIME.exec(name) ?? [];
  // A unit in the plural belongs to a time. AMOUNT_IN_TIME knows the exceptions, such as "beats/mins".
  if (unit === undefined || /s$/i.test(unit)) return false;
  const quantity = toWords(before).join(' ');
  return !IS_DURATION.test(quantity) && !(HAS_DURATION.test(quantity) && /^(min|hr?)$/i.test(unit));
}

/** "dose per day" and "cups a day", but not "arm a day", because this "a" is the name of an arm. */
const RATE_WORDS = new RegExp(`\\b(per|each|every)\\b[\\s\\d]*(other )?${TIME_UNIT}|s (a (day|week|month|year)|an hour)\\b`);

/** Units and things that somebody counts. When one of them stands before the time, the name is a rate. One letter alone needs a bracket, because "Arm G" is no gram. */
const AMOUNT = '(?<![\\p{L}\\d])([pnuµμmk]g|mcg|[pnuµμm]?mol|[uµμmd]l|(?<=\\()[gl]|iu|kcal|kj|beats|breaths|counts|events|episodes|doses|visits|cups|drinks|steps)';
/** "mg/24 hours", "visits/6 months" and "beats/mins". */
const AMOUNT_IN_TIME = new RegExp(`${AMOUNT}\\s*/\\s*[\\d.]*\\s*(${TIME_UNITS})(?![a-z])`, 'iu');
/** "mL min-1" and "mL kg-1 min-1". Without an amount before it, "day-1" is the day before the start. */
const MINUS_ONE = new RegExp(`${AMOUNT}([-−]1)?\\s+(${TIME_UNITS})[-−]1(?!\\d)`, 'iu');
/** "min⁻¹" and "min^-1". */
const RAISED = new RegExp(`(?<![a-z])(${TIME_UNITS})\\s*(\\^\\s*[-−]1(?!\\d)|⁻¹)`, 'i');
/** "per 1000 person years" says how long people were observed. "subject_day" is a day of the study. */
const PEOPLE_IN_TIME = new RegExp(`\\bper [\\d ]*(person|patient|participant|subject|animal)s? ${TIME_UNIT}|\\bperson (days|weeks|months|years)\\b`);

/** True for column names such as "dose_mg/day" and "visits_per_year". */
export function isRateName(name: string): boolean {
  const words = toWords(name).join(' ');
  // "Time since last doses/hours" is a time.
  if (AMOUNT_IN_TIME.test(name) && !HAS_DURATION.test(words)) return true;
  return hasPerSlash(name) || MINUS_ONE.test(name) || RAISED.test(name) || RATE_WORDS.test(words) || PEOPLE_IN_TIME.test(toWords(name.replaceAll('/', ' per ')).join(' '));
}

/** True for entries such as "5 mg/day". */
export const isRateEntry = (entry: string) => RATE.test(entry);
