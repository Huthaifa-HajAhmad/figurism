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

type FoundDomain = Domain & { source: 'table' | 'estimate' | 'mistake' };

/**
 * Domains of the table. The same domain can repeat in a protein, so every pair of borders is one domain.
 * Without borders, a domain reaches from the first to the last mutation in it.
 */
function findDomains(rows: Row[], { pos, domain, start, end }: ProteinColumns): FoundDomain[] {
  if (!domain) return [];
  const named = rows.filter((row) => readLabel(row[domain]));
  return [...group(named, (row) => readLabel(row[domain])!)].flatMap(([name, members]): FoundDomain[] => {
    const pairs = new Map(members.flatMap((row) => {
      const [first, last] = [start, end].map((column) => (column ? readNumber(row[column]) : null));
      return first === null || last === null ? [] : [[`${first}-${last}`, { name, start: first, end: last }] as const];
    }));
    if (pairs.size > 0) return [...pairs.values()].map((pair) => ({ ...pair, source: pair.start <= pair.end ? 'table' : 'mistake' }));
    const positions = numbersIn(members, pos);
    return [{ name, start: Math.min(...positions), end: Math.max(...positions), source: 'estimate' }];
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
  const domains = [...typed, ...others.filter(({ source }) => source !== 'mistake').map(({ name, start, end }) => ({ name, start, end }))];
  const last = Math.max(...positions, ...domains.map(({ end }) => end));

  const behind = length ? positions.filter((position) => position > length).length : 0;
  const listNames = (start: string, found: Domain[]) =>
    found.length > 0 ? `${start}: ${[...new Set(found.map(({ name }) => name))].join(', ')}` : '';
  return {
    end: length ? Math.max(length, last) : last * 1.05,
    domains,
    notes: [
      note,
      behind > 0 ? `${behind === 1 ? '1 mutation lies' : `${behind} mutations lie`} behind the given protein length of ${length}` : '',
      listNames(`Domains that end behind the given protein length of ${length}`, domains.filter(({ end }) => length && end > length)),
      listNames('Domains whose end comes before their start are left out', others.filter(({ source }) => source === 'mistake')),
      listNames('Domain borders estimated from the mutations', others.filter(({ source }) => source === 'estimate')),
    ],
  };
}
