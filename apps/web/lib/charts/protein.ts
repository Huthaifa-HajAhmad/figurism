import { group } from 'd3';
import type { EditorStyles } from '../figures/types';
import { readLabel, readNumber, type Row } from './values';

export interface Domain {
  name: string;
  start: number;
  end: number;
}

interface ProteinColumns {
  pos: string;
  domain?: string;
  length?: string;
  start?: string;
  end?: string;
}

export interface Protein {
  /** The last amino acid that the axis shows. */
  end: number;
  domains: Domain[];
  /** What is estimated, or does not fit together. */
  notes: string[];
}

/** For example "DNA binding 102-292" or "SH2: 300 – 390". */
const DOMAIN_LINE = /^(.*?\S)[\s,:;]+(\d+)\s*[-–]\s*(\d+)$/;

/** Reads the domains that the user typed, one in each line. */
export function readDomainList(text: string): { domains: Domain[]; unreadable: string[] } {
  const [domains, unreadable]: [Domain[], string[]] = [[], []];
  for (const line of text.split('\n').map((part) => part.trim()).filter(Boolean)) {
    const [, name, start, end] = DOMAIN_LINE.exec(line) ?? [];
    if (name && Number(start) <= Number(end)) domains.push({ name, start: Number(start), end: Number(end) });
    else unreadable.push(line);
  }
  return { domains, unreadable };
}

const numbersIn = (rows: Row[], column?: string) => (column ? rows.map((row) => readNumber(row[column])).filter((value) => value !== null) : []);

/** Domains of the table. Without columns for the borders, they reach from the first to the last mutation in them. */
function findDomains(rows: Row[], { pos, domain, start, end }: ProteinColumns): (Domain & { isEstimated: boolean })[] {
  if (!domain) return [];
  const named = rows.filter((row) => readLabel(row[domain]));
  return [...group(named, (row) => readLabel(row[domain])!)].map(([name, members]) => {
    const [starts, ends] = [numbersIn(members, start), numbersIn(members, end)];
    const isEstimated = starts.length === 0 || ends.length === 0;
    const [first, last] = isEstimated ? [numbersIn(members, pos), numbersIn(members, pos)] : [starts, ends];
    return { name, start: Math.min(...first), end: Math.max(...last), isEstimated };
  });
}

/** The length that the user or the table gives, and a note when there is none. */
function findLength(rows: Row[], column: string | undefined, styles?: EditorStyles): { length?: number; note: string } {
  if (styles?.proteinLength && styles.proteinLength > 0) return { length: styles.proteinLength, note: '' };
  const lengths = [...new Set(numbersIn(rows, column))].filter((length) => length > 0);
  if (lengths.length === 1) return { length: lengths[0], note: '' };
  const reason = lengths.length > 1 ? `"${column}" holds different lengths` : 'The length of the protein is not given';
  return { note: `${reason}, so the axis ends after the last mutation` };
}

/** Finds the length and the domains of the protein. The user comes first, then the table. The rest is estimated, with a note. */
export function describeProtein(rows: Row[], columns: ProteinColumns, styles?: EditorStyles): Protein {
  const positions = numbersIn(rows, columns.pos);
  const { length, note } = findLength(rows, columns.length, styles);
  const typed = readDomainList(styles?.proteinDomains ?? '').domains;
  const others = findDomains(rows, columns).filter(({ name }) => typed.every((domain) => domain.name.toLowerCase() !== name.toLowerCase()));
  const domains = [...typed, ...others];
  const last = Math.max(...positions, ...domains.map(({ end }) => end));

  const behind = length ? positions.filter((position) => position > length).length : 0;
  const estimated = others.filter(({ isEstimated }) => isEstimated).map(({ name }) => name);
  return {
    end: length ? Math.max(length, last) : last * 1.05,
    domains: domains.map(({ name, start, end }) => ({ name, start, end })),
    notes: [
      note,
      behind > 0 ? `${behind === 1 ? '1 mutation lies' : `${behind} mutations lie`} behind the given protein length of ${length}` : '',
      estimated.length > 0 ? `Domain borders estimated from the mutations: ${estimated.join(', ')}` : '',
    ],
  };
}
