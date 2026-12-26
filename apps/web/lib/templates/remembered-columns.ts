import { z } from 'zod';
import { getPageAccount, isSavingStopped } from '../storage/current-user';
import { completeMappings, type MatchableColumn } from './column-matching';
import { isTypeCompatible } from './column-types';
import type { TemplateConfig } from './schema';
import { allSlots, keepOpenSlots } from './slots';

/** What the user once chose: this column has this role in this chart. It holds names only, and never a value of the table. */
const rememberedSchema = z.object({ chart: z.string(), role: z.string(), column: z.string().min(1) });
export type RememberedColumn = z.infer<typeof rememberedSchema>;

/** The owner is the id of the account that was signed in. A list of a guest has none. */
const listSchema = z.object({ owner: z.string().optional(), names: z.array(rememberedSchema) });

type Mappings = Record<string, string>;

/** A column that the user chose by hand. An empty column means that the user wants none for this role. */
export interface ColumnPick {
  chart: string;
  role: string;
  column: string;
}

/** Only in this browser. No account gets this list. */
const KEY = 'figurism_column_names_v1';
const MOST_NAMES = 200;
/** The browser tells other tabs about a change ("storage"), but not the page that made it. */
const LIST_CHANGED = 'figurism:column-names-changed';

/** "TV_d21" and "tv d21" are the same name. Letters such as "Δ" and signs such as "+" stay, because "ΔCt" is not "Ct". */
const nameOf = (column: string) =>
  column.normalize('NFKC').replace(/([a-z\d])([A-Z])/g, '$1 $2').toLowerCase().split(/[^\p{L}\p{N}+%]+/u).filter(Boolean).join(' ');

/** The stored text, or an empty text when the browser does not allow to read it. */
export function readStoredNames(): string {
  if (typeof window === 'undefined') return '';
  try {
    return localStorage.getItem(KEY) ?? '';
  } catch {
    return '';
  }
}

/** The list of this browser, the newest choice first. A list that nobody can read, or that belongs to another account, is an empty one. */
export function readRemembered(): RememberedColumn[] {
  const text = readStoredNames();
  if (!text) return [];
  try {
    const { owner, names } = listSchema.parse(JSON.parse(text));
    return owner === undefined || owner === getPageAccount() ? names : [];
  } catch {
    return [];
  }
}

/** Calls the listener after every change of the list, also in another tab. It returns a function that stops this. */
export function onRememberedChange(listener: () => void): () => void {
  window.addEventListener('storage', listener);
  window.addEventListener(LIST_CHANGED, listener);
  return () => {
    window.removeEventListener('storage', listener);
    window.removeEventListener(LIST_CHANGED, listener);
  };
}

function write(names: RememberedColumn[]): void {
  try {
    if (names.length === 0) localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, JSON.stringify({ owner: getPageAccount(), names: names.slice(0, MOST_NAMES) }));
  } catch (err) {
    // The figure itself and signing out are more important than this list, so this is no error for the user.
    console.error('The names of the columns could not be stored:', err);
  }
  window.dispatchEvent(new Event(LIST_CHANGED));
}

function store(names: RememberedColumn[]): void {
  // The user signed out in this or in another tab. The browser has forgotten the list already.
  if (!isSavingStopped()) write(names);
}

export const forgetAllColumns = () => write([]);

const isAbout = (template: TemplateConfig, role: string, column: string) => (item: RememberedColumn) =>
  item.chart === template.id && item.role === role && item.column === nameOf(column);

export const isRemembered = (list: RememberedColumn[], template: TemplateConfig, role: string, column: string) => list.some(isAbout(template, role, column));

export const forgetColumn = (template: TemplateConfig, role: string, column: string) =>
  store(readRemembered().filter((item) => !isAbout(template, role, column)(item)));

/** The columns of a table that the user chose before for the roles of this chart. */
export function recallColumns(template: TemplateConfig, columns: MatchableColumn[], remembered: RememberedColumn[]): Mappings {
  const found: Mappings = {};
  for (const { chart, role, column } of remembered) {
    // Some charts accept two kinds of tables. The newest choice decides for one of them.
    const slot = chart === template.id ? allSlots(keepOpenSlots(template, found)).find(({ name }) => name === role) : undefined;
    if (!slot) continue;
    const match = columns.find(({ name, inferredType }) => nameOf(name) === column && isTypeCompatible(inferredType, slot.acceptedTypes) && !Object.values(found).includes(name));
    if (match) found[role] = match.name;
  }
  return found;
}

/** Adds remembered columns to the roles that are still open. */
export function addRemembered(template: TemplateConfig, columns: MatchableColumn[], chosen: Mappings, remembered: RememberedColumn[]): Mappings {
  const free = columns.filter(({ name }) => !Object.values(chosen).includes(name));
  return { ...recallColumns(keepOpenSlots(template, chosen), free, remembered), ...chosen };
}

/**
 * Remembers what the user corrected by hand and kept until the figure was finished ("mappings").
 * A column that the app finds by itself is not stored. Another choice for a role replaces the older names
 * that are in the same table, or they would come back in the next one.
 */
export function rememberColumns(template: TemplateConfig, columns: MatchableColumn[], mappings: Mappings, picks: ColumnPick[]): void {
  const known = readRemembered();
  const guessed = completeMappings(template, columns, {});
  const typeOf = (name: string) => columns.find((column) => column.name === name)?.inferredType;
  const kept = allSlots(template).filter(({ name }) =>
    picks.some(({ chart, role, column }) => chart === template.id && role === name && column === (mappings[name] ?? '')));
  const added = kept
    .filter(({ name, acceptedTypes }) => mappings[name] && mappings[name] !== guessed[name] && isTypeCompatible(typeOf(mappings[name]), acceptedTypes))
    .map(({ name }) => ({ chart: template.id, role: name, column: nameOf(mappings[name]) }))
    .filter(({ column }) => column !== '');
  const inTable = new Set(columns.map(({ name }) => nameOf(name)));
  const isReplaced = ({ chart, role, column }: RememberedColumn) => chart === template.id && kept.some(({ name }) => name === role) && inTable.has(column);
  if (added.length === 0 && !known.some(isReplaced)) return;
  store([...added, ...known.filter((item) => !isReplaced(item))]);
}
