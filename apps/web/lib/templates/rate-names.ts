import { toWords } from './column-words';

const TIME_UNITS = 'minutes?|mins?|hours?|hrs?|h|days?|d|weeks?|wks?|months?|mo|years?|yrs?';
const TIME_UNIT = `(${TIME_UNITS})\\b`;
/** "5 mg/day", "10 mg per week" and "every 3 weeks" say how much or how often, and not when. "Visit 1 / 6 months" and "Baseline / Day 0" say when, and so does "Arm A Day 0". */
const RATE = new RegExp(`/\\s*${TIME_UNIT}(?!\\s*[+-]?\\d)|\\b(per|each|every)\\b[\\s\\d.-]*(other\\s+)?${TIME_UNIT}|\\ban?\\s+${TIME_UNIT}(?!\\s*[+-]?\\d)`, 'i');

/** The part before the last slash with a time behind it, and this time. A name can go on behind it, as in "dose_mg/day_baseline". */
const SLASH_TIME = new RegExp(`^(.*)/\\s*(${TIME_UNITS})(?![a-z])(?!\\s*[+-]?\\d)`, 'i');
const DURATION = '(time|timepoints?|time points?|visit|duration|follow ?up|incubation|exposure)';
const IS_DURATION = new RegExp(`^(t|${DURATION})$`);
const HAS_DURATION = new RegExp(`\\b${DURATION}\\b`);

/** Names that end with a time, such as "Follow-up time" and "Treatment duration", and times of patients, such as the overall survival. */
const ENDS_WITH_DURATION = /\b(follow ?up|duration|incubation)( time| period)?$|^(os|pfs|dfs|efs|rfs|age|age at \w+)$|\bsurvival( time)?$|^time to /;

/** A slash means "per" in "visits/year" and "screen_time/day". In "Time/h", "Retention time/min" and "Duration/days" it stands between a name and its unit. */
function hasPerSlash(name: string): boolean {
  const [, before, unit] = SLASH_TIME.exec(name) ?? [];
  // A unit in the plural belongs to a time. isRateName knows the exceptions, such as "beats/mins".
  if (unit === undefined || /s$/i.test(unit)) return false;
  const quantity = toWords(before).join(' ');
  return !IS_DURATION.test(quantity) && !ENDS_WITH_DURATION.test(quantity) && !(HAS_DURATION.test(quantity) && /^(min|minute|hr?)$/i.test(unit));
}

/** "dose per day" and "cups a day", but not "arm a day", because this "a" is the name of an arm. */
const RATE_WORDS = new RegExp(`\\b(per|each|every)\\b[\\s\\d]*(other )?${TIME_UNIT}|s (a (day|week|month|year)|an hour)\\b`);

/** Units of an amount. One letter alone needs a bracket or a slash before it, because "Arm G" is no gram. */
const UNIT = '(?<!\\p{L})([pnuµμmk]g|mcg|[pnuµμm]?mol|meq|[uµμmd]l|(?<=[([/])[glu]|iu|kcal|kj|beats|breaths)';
/** Things that somebody counts. */
const COUNT = '(?<!\\p{L})(counts|events|episodes|doses|visits|cups|drinks|steps)';
const inTime = (amount: string) => new RegExp(`${amount}\\s*/\\s*([\\d.]+[\\s_-]*)?(${TIME_UNITS})(?![a-z])`, 'iu');
/** "mg/24 hours" and "beats/mins". */
const UNIT_IN_TIME = inTime(UNIT);
/** "visits/6 months", but not "Interval between visits/weeks". */
const COUNT_IN_TIME = inTime(COUNT);
const BETWEEN = /\b(since|between|until|interval|delay|latency)\b/;

const DOT = '[\\s·•.*]';
/** "mg day-1" and "mg m-2 day-1". Without an amount before it, "day-1" is the day before the start, and also in "weight_kg_day-1" and "CRP mg/L day-1". */
const MINUS_ONE = new RegExp(`(?<!/)(${UNIT}|${COUNT})([-−]1)?(${DOT}[a-z]{1,3}[-−]\\d)?${DOT}(${TIME_UNITS})[-−]1(?!\\d)`, 'iu');
/** "mL_kg-1_min-1" and "nmol/g min-1". Nobody writes "min-1" for a minute before the start, so more signs can stand before it. */
const PER_MINUTE = new RegExp(`(${UNIT}|${COUNT})[^()[\\]]{0,15}(_|${DOT})(min|hr?)[-−]1(?!\\d)`, 'iu');
/** "min⁻¹", "min^-1" and "min^(-1)". */
const RAISED = new RegExp(`(?<![a-z])(${TIME_UNITS})(\\^\\(?[-−]1(?!\\d)|⁻¹)`, 'i');
const hasExponent = (text: string) => [MINUS_ONE, PER_MINUTE, RAISED].some((rule) => rule.test(text));

/** "per 1000 person years" says how long people were observed. "subject_day" is a day of the study. */
const PEOPLE_IN_TIME = new RegExp(`\\bper [\\d ]*(person|patient|participant|subject|animal)s? ${TIME_UNIT}|\\bperson (days|weeks|months|years)\\b`);
/** The slash in "events/patient-year" and "events/100 patient-years", but not in "Visit / subject_day". */
const PEOPLE_SLASH = /(?<=[a-z]s)\/|\/(?=\s?\d)/gi;

/** True for column names such as "dose_mg/day" and "visits_per_year". */
export function isRateName(name: string): boolean {
  const words = toWords(name).join(' ');
  const isCount = COUNT_IN_TIME.test(name) && !HAS_DURATION.test(words) && !BETWEEN.test(words);
  return isCount || UNIT_IN_TIME.test(name) || hasPerSlash(name) || hasExponent(name)
    || RATE_WORDS.test(words) || PEOPLE_IN_TIME.test(toWords(name.replace(PEOPLE_SLASH, ' per ')).join(' '));
}

/** "5 mg/24 hours". With spaces around the slash, as in "10 ng / 24 h", it can also be a dose and a time. */
const ENTRY_IN_TIME = new RegExp(`${UNIT}/[\\d.]+[\\s_-]*(${TIME_UNITS})(?![a-z])`, 'iu');

/** True for entries such as "5 mg/day". */
export const isRateEntry = (entry: string) => RATE.test(entry) || ENTRY_IN_TIME.test(entry) || hasExponent(entry);
