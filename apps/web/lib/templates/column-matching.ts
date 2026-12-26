import { isCorrectedPValue } from '../charts/values';
import type { ColumnProfile, ColumnType } from '../parser/types';
import { fits, freeTypeOf, isTypeCompatible } from './column-types';
import { toWords } from './column-words';
import type { TemplateConfig, TemplateSlot } from './schema';
import { allSlots, keepOneTable, keepOpenSlots } from './slots';

/** With the values of the column, a chart can also use the numbers 0 and 1 as groups. */
export interface MatchableColumn extends Partial<Pick<ColumnProfile, 'uniqueCount' | 'sampleValues'>> {
  name: string;
  inferredType?: ColumnType;
}

const takesNumbers = (slot: TemplateSlot) => isTypeCompatible('numerical', slot.acceptedTypes);

/**
 * Tells which column can have which role. Only general charts take numbers as groups: in the others, a number in the role of a name would mislead.
 * They do it only for a role that they need, and only when enough other numbers are left for the values.
 */
function findFit({ category, dataRequirements: { requiredSlots } }: TemplateConfig, columns: MatchableColumn[]) {
  const numberCount = columns.filter(({ inferredType }) => inferredType === 'numerical').length;
  const canSpareNumbers = category === 'universal' && numberCount > requiredSlots.filter(takesNumbers).length;
  return ({ inferredType, uniqueCount, sampleValues }: MatchableColumn, slot: TemplateSlot): boolean => {
    if (isTypeCompatible(inferredType, slot.acceptedTypes)) return true;
    if (!canSpareNumbers || !requiredSlots.includes(slot) || !inferredType || uniqueCount === undefined || !sampleValues) return false;
    return fits(freeTypeOf({ inferredType, uniqueCount, sampleValues }), slot);
  };
}

/**
 * How well a column name fits a hint: 3 = same name, 2 = the hint is a word in the name,
 * 1 = the name contains the hint, 0 = no match. Short hints such as "or" must be whole words,
 * because they also appear by accident inside other words ("cohort").
 */
function scoreName(columnName: string, hint: string): number {
  const words = toWords(columnName);
  const joinedName = words.join('');
  const joinedHint = toWords(hint).join('');
  if (joinedName === joinedHint) return 3;
  if (words.includes(joinedHint)) return 2;
  return joinedHint.length >= 4 && joinedName.includes(joinedHint) ? 1 : 0;
}

/**
 * Finds a column for each role ("slot") of a template, such as x or p-value, by its name.
 * The best fits are assigned first, and every column is used once.
 */
export function matchByName(template: TemplateConfig, columns: MatchableColumn[]): Record<string, string> {
  const hints = template.detectionRules?.columnNameHints ?? {};
  const canTake = findFit(template, columns);

  // A chart that knows corrected p-values prefers them: uncorrected ones make too many results look significant.
  const score = (slot: string, column: string, hint: string) =>
    hints[slot]?.includes('padj') && isCorrectedPValue(column) ? 4 : scoreName(column, hint);

  const candidates = allSlots(template).flatMap((slot) =>
    [slot.name, ...(hints[slot.name] ?? [])].flatMap((hint) =>
      columns
        .filter((column) => canTake(column, slot))
        .map((column) => ({ slot: slot.name, column: column.name, score: score(slot.name, column.name, hint) }))
        .filter((candidate) => candidate.score > 0)
    )
  );

  const mappings: Record<string, string> = {};
  // The sort keeps the original order for equal scores: required slots first, then the order of the hints.
  for (const { slot, column } of candidates.sort((a, b) => b.score - a.score)) {
    if (!mappings[slot] && !Object.values(mappings).includes(column)) mappings[slot] = column;
  }
  return keepOneTable(template, mappings);
}

/**
 * The mappings that a chart uses: the choices of the user, and suggestions for the roles without a choice.
 * An empty text is also a choice: the user does not want a column for that optional role.
 */
export function completeMappings(
  template: TemplateConfig,
  columns: MatchableColumn[],
  chosen: Record<string, string>
): Record<string, string> {
  const isValid = (name?: string) => name === '' || columns.some((column) => column.name === name);
  const kept = Object.fromEntries(allSlots(template)
    .filter((slot) => isValid(chosen[slot.name]))
    .map((slot) => [slot.name, chosen[slot.name]]));
  const free = columns.filter(({ name }) => !Object.values(kept).includes(name));
  return { ...suggestMappings(keepOpenSlots(template, kept), free), ...kept };
}

/** Suggests a column for each role of a template. */
export function suggestMappings(template: TemplateConfig, columns: MatchableColumn[]): Record<string, string> {
  const mappings = matchByName(template, columns);

  // General charts work with any column of the right type, so an open role takes the first free one.
  // Specialized charts stay incomplete instead: guessing which column is a p-value would mislead.
  if (template.category !== 'universal') return mappings;
  const canTake = findFit(template, columns);
  // Roles for names choose first. Otherwise, the first number would be the value, also when it is the code of a group.
  const slots = [...template.dataRequirements.requiredSlots].sort((a, b) => Number(takesNumbers(a)) - Number(takesNumbers(b)));
  for (const slot of slots) {
    if (mappings[slot.name]) continue;
    const free = columns.filter((column) => column.inferredType && !Object.values(mappings).includes(column.name) && canTake(column, slot));
    const found = free.find(({ inferredType }) => isTypeCompatible(inferredType, slot.acceptedTypes)) ?? free[0];
    if (found) mappings[slot.name] = found.name;
  }
  return mappings;
}
