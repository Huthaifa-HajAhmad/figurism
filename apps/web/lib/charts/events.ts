import { readNumber } from './values';

const EVENT_WORDS = /^(1|true|yes|y|event|died|dead|death|deceased)$/;
const CENSORED_WORDS = /^(0|false|no|n|censored|alive|living)$/;
/** Numbers that often stand for a missing answer. */
const MISSING_CODES = [9, 99, 999, -9, -99, -999];

/** A number with its meaning, such as "1:DECEASED" in the tables of TCGA. */
const CODED = /^(\d):\s*(\S[\s\S]*)$/;
const HAPPENING = String.raw`(?:event|died|dead|death|deceased|recurr\w*|relapsed?|progress\w*)\b`;
const EVENT_PART = new RegExp(String.raw`\b(?:yes\b|${HAPPENING})`);
const NO = '(?:no|not|non|never|without|absence of|free of|free from)';
const FILLER = '(?:(?:evidence|signs?|of|known|documented|further|local|distant|clinical|disease|tumou?r) ){0,5}';
/** The event did not happen, as in "no event", "no evidence of progression or death", "progression free" or "DiseaseFree". */
const NO_EVENT_PART = new RegExp(String.raw`\b${NO} ${FILLER}${HAPPENING}(?: (?:or|and) ${FILLER}${HAPPENING})*|\b\w+ ?free\b`, 'g');
/** "Not yet progressed" and "death: no": other words or signs stand between, so it is not clear what did not happen. "Died, no autopsy" is clear. */
const UNCLEAR_PART = new RegExp(
  String.raw`\b(?:no|not|non|never|without)\b[^,;.()]*\b${HAPPENING}|\b(?:event|death|recurr\w*|relapsed?|progress\w*)\b[^,;.()]*\b(?:not?|none|absent)\b`
);
const CENSORED_PART = /^no\b(?! \w)|\b(censored|alive|living)\b/;

const textOf = (value: unknown) => String(value ?? '').trim().toLowerCase();

/** What the words after a code say. null: nothing, or both, as in "0:ALIVE OR DEAD TUMOR FREE". */
function readWords(text: string): boolean | null {
  const words = text.replace(/[_-]+/g, ' ');
  // "No event" also contains the word "event".
  const others = words.replace(NO_EVENT_PART, '');
  if (UNCLEAR_PART.test(others)) return null;
  const isCensored = others !== words || CENSORED_PART.test(words);
  const isEvent = EVENT_PART.test(others);
  return isEvent === isCensored ? null : isEvent;
}

/**
 * Reads values such as "1:DECEASED". The words are clearer than the number, because the numbers have two codings (0/1 and 1/2).
 * The number decides only for unclear words, and only when the clear words of the column agree with it.
 */
function parseCoded(texts: string[]): (boolean | null)[] {
  const parts = texts.map((text) => CODED.exec(text)).map((match) => match && { code: match[1], event: readWords(match[2]) });
  const codes = new Set(parts.flatMap((part) => part?.code ?? []));
  const hasTwoCodings = [...codes].some((code) => !['0', '1', '2'].includes(code)) || (codes.has('0') && codes.has('2'));
  const eventCode = codes.has('2') ? '2' : '1';
  const isReliable = !hasTwoCodings && parts.every((part) => !part || part.event === null || part.event === (part.code === eventCode));
  return parts.map((part) => (part ? part.event ?? (isReliable ? part.code === eventCode : null) : null));
}

/**
 * Reads an event column. It understands 1/0, true/false, words such as "died" and "alive",
 * TCGA values such as "1:DECEASED", and the 1/2 coding of the R package "survival".
 * Unknown values give null. A column with 2 and also another number, such as 0 or 3, gives only null: the 2 can be a competing event or a grade,
 * so a guess could turn patients with the event into censored ones. The same is true for a 2 beside words such as "yes".
 */
export function parseEvents(values: unknown[]): (boolean | null)[] {
  const texts = values.map(textOf);
  const numbers = values.map(readNumber);
  const usesOneAndTwo = numbers.includes(2);
  if (usesOneAndTwo) {
    const isOtherCode = numbers.some((code) => code !== null && ![1, 2, ...MISSING_CODES].includes(code));
    const hasWords = texts.some((text, i) => numbers[i] === null && (EVENT_WORDS.test(text) || CENSORED_WORDS.test(text)));
    return numbers.map((code) => (isOtherCode || hasWords || (code !== 1 && code !== 2) ? null : code === 2));
  }
  const coded = parseCoded(texts);
  return texts.map((text, i) => (EVENT_WORDS.test(text) ? true : CENSORED_WORDS.test(text) ? false : coded[i]));
}
