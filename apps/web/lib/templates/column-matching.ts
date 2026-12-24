import type { ColumnType } from '../parser/types';
import type { TemplateConfig } from './schema';

export interface MatchableColumn {
  name: string;
  inferredType?: ColumnType;
}

const TYPE_MAP: Record<string, string[]> = {
  numerical: ['number', 'integer', 'float'],
  categorical: ['string', 'text'],
  text: ['string', 'categorical'],
  date: ['time', 'datetime'],
  boolean: ['bool', 'categorical'],
  genomic_id: ['gene', 'string', 'text'],
};

export function isTypeCompatible(type: ColumnType | undefined, acceptedTypes: string[]): boolean {
  if (!type || acceptedTypes.includes(type)) return true;
  return acceptedTypes.some((accepted) => TYPE_MAP[type]?.includes(accepted));
}

/** Splits "log2FoldChange" and "odds_ratio" into lower-case words. */
function toWords(name: string): string[] {
  return name
    .replace(/([a-z\d])([A-Z])/g, '$1 $2')
    .toLowerCase()
    .split(/[^a-z\d]+/)
    .filter(Boolean);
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

/** Names of p-values that are corrected for many tests, such as "padj", "q_value" or "FDR_BH". */
const isCorrectedPValue = (name: string) =>
  toWords(name).some((word) => /^(p?adj(ust(ed)?)?|q|qval(ue)?|fdr|bonferroni|holm)$/.test(word));

/**
 * Finds a column for each role ("slot") of a template, such as x or p-value, by its name.
 * The best fits are assigned first, and every column is used once.
 */
export function matchByName(template: TemplateConfig, columns: MatchableColumn[]): Record<string, string> {
  const { requiredSlots, optionalSlots = [] } = template.dataRequirements;
  const hints = template.detectionRules?.columnNameHints ?? {};

  const score = (slot: string, column: string, hint: string) => {
    const fit = scoreName(column, hint);
    // A chart that knows corrected p-values prefers them: uncorrected ones make too many results look significant.
    const isPreferred = fit > 0 && hints[slot]?.includes('padj') && isCorrectedPValue(column);
    return isPreferred ? 4 : fit;
  };

  const candidates = [...requiredSlots, ...optionalSlots].flatMap((slot) =>
    [slot.name, ...(hints[slot.name] ?? [])].flatMap((hint) =>
      columns
        .filter((column) => isTypeCompatible(column.inferredType, slot.acceptedTypes))
        .map((column) => ({ slot: slot.name, column: column.name, score: score(slot.name, column.name, hint) }))
        .filter((candidate) => candidate.score > 0)
    )
  );

  const mappings: Record<string, string> = {};
  // The sort keeps the original order for equal scores: required slots first, then the order of the hints.
  for (const { slot, column } of candidates.sort((a, b) => b.score - a.score)) {
    if (!mappings[slot] && !Object.values(mappings).includes(column)) mappings[slot] = column;
  }
  return mappings;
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
  const { requiredSlots, optionalSlots = [] } = template.dataRequirements;
  const isValid = (name?: string) => name === '' || columns.some((column) => column.name === name);
  const kept = [...requiredSlots, ...optionalSlots]
    .filter((slot) => isValid(chosen[slot.name]))
    .map((slot) => [slot.name, chosen[slot.name]]);
  return { ...suggestMappings(template, columns), ...Object.fromEntries(kept) };
}

/** Suggests a column for each role of a template. */
export function suggestMappings(template: TemplateConfig, columns: MatchableColumn[]): Record<string, string> {
  const mappings = matchByName(template, columns);

  // General charts work with any column of the right type, so an open role takes the first free one.
  // Specialized charts stay incomplete instead: guessing which column is a p-value would mislead.
  if (template.category !== 'universal') return mappings;
  for (const slot of template.dataRequirements.requiredSlots) {
    if (mappings[slot.name]) continue;
    const used = Object.values(mappings);
    const free = columns.find(
      ({ name, inferredType }) => inferredType && !used.includes(name) && isTypeCompatible(inferredType, slot.acceptedTypes)
    );
    if (free) mappings[slot.name] = free.name;
  }
  return mappings;
}
