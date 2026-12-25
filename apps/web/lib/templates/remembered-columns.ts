import { z } from 'zod';
import { isSavingStopped } from '../storage/current-user';
import { completeMappings, isTypeCompatible, type MatchableColumn } from './column-matching';
import { toWords } from './column-words';
import type { TemplateConfig } from './schema';
import { allSlots, followChoice } from './slots';

/** What the user once chose: this column has this role in this chart. It holds names only, and never a value of the table. */
const rememberedSchema = z.object({ chart: z.string(), role: z.string(), column: z.string() });
export type RememberedColumn = z.infer<typeof rememberedSchema>;

type Mappings = Record<string, string>;

/** Only in this browser. No account gets this list. */
const KEY = 'figurism_column_names_v1';
const MOST_NAMES = 200;

/** "TV_d21" and "tv d21" are the same name. */
const nameOf = (column: string) => toWords(column).join(' ');

/** The list of this browser, the newest choice first. A list that nobody can read is an empty one. */
export function readRemembered(): RememberedColumn[] {
  if (typeof window === 'undefined') return [];
  try {
    return z.array(rememberedSchema).catch([]).parse(JSON.parse(localStorage.getItem(KEY) ?? '[]'));
  } catch {
    return [];
  }
}

function store(list: RememberedColumn[]): void {
  // The user signed out in this or in another tab. The browser has forgotten the list already.
  if (isSavingStopped()) return;
  try {
    localStorage.setItem(KEY, JSON.stringify(list.slice(0, MOST_NAMES)));
  } catch (err) {
    // The figure itself is more important than this list, so a full storage is no error for the user.
    console.error('The names of the columns could not be stored:', err);
  }
}

export const forgetAllColumns = () => localStorage.removeItem(KEY);

const isAbout = (template: TemplateConfig, role: string, column: string) => (item: RememberedColumn) =>
  item.chart === template.id && item.role === role && item.column === nameOf(column);

export const isRemembered = (list: RememberedColumn[], template: TemplateConfig, role: string, column: string) => list.some(isAbout(template, role, column));

export const forgetColumn = (template: TemplateConfig, role: string, column: string) =>
  store(readRemembered().filter((item) => !isAbout(template, role, column)(item)));

/** The columns of a table that the user chose before for the roles of this chart. */
export function recallColumns(template: TemplateConfig, columns: MatchableColumn[], remembered: RememberedColumn[]): Mappings {
  const slots = new Map(allSlots(template).map((slot) => [slot.name, slot]));
  let found: Mappings = {};
  for (const { chart, role, column } of remembered) {
    const slot = slots.get(role);
    if (chart !== template.id || !slot || found[role]) continue;
    const match = columns.find(({ name, inferredType }) => nameOf(name) === column && isTypeCompatible(inferredType, slot.acceptedTypes) && !Object.values(found).includes(name));
    // Some charts accept two kinds of tables. The newest choice decides for one of them.
    if (match) found = { ...followChoice(template, { [role]: match.name }, found), ...found };
  }
  return found;
}

/** Adds remembered columns to the roles that are still open. */
export function addRemembered(template: TemplateConfig, columns: MatchableColumn[], chosen: Mappings, remembered: RememberedColumn[]): Mappings {
  const free = columns.filter(({ name }) => !Object.values(chosen).includes(name));
  return { ...followChoice(template, recallColumns(template, free, remembered), chosen), ...chosen };
}

/**
 * Remembers what the app could not find by itself. "mappings" are the columns of a finished figure.
 * An older choice that the user did not keep is forgotten, or it would come back in the next table.
 */
export function rememberColumns(template: TemplateConfig, columns: MatchableColumn[], mappings: Mappings): void {
  const known = readRemembered();
  const guessed = completeMappings(template, columns, {});
  const roles = allSlots(template).map(({ name }) => name);
  const corrected = roles.filter((role) => mappings[role] && mappings[role] !== guessed[role]);
  const recalled = Object.entries(recallColumns(template, columns, known));
  const isDropped = (item: RememberedColumn) => recalled.some(([role, column]) => mappings[role] !== column && isAbout(template, role, column)(item));
  const isRepeated = (item: RememberedColumn) => corrected.some((role) => isAbout(template, role, mappings[role])(item));
  const added = corrected.map((role) => ({ chart: template.id, role, column: nameOf(mappings[role]) })).filter(({ column }) => column !== '');
  if (added.length === 0 && !known.some(isDropped)) return;
  store([...added, ...known.filter((item) => !isDropped(item) && !isRepeated(item))]);
}
