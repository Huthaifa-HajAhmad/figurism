import type { TemplateConfig, TemplateSlot } from './schema';

type Mappings = Record<string, string>;

const isIn = (slots: TemplateSlot[], name: string) => slots.some((slot) => slot.name === name);
const isComplete = (slots: TemplateSlot[], mappings: Mappings) => slots.length > 0 && slots.every(({ name }) => mappings[name]);
const without = (mappings: Mappings, slots: TemplateSlot[]) =>
  Object.fromEntries(Object.entries(mappings).filter(([name]) => !isIn(slots, name)));

/** Every role ("slot") of a chart. Some charts accept two kinds of tables, and a figure uses the roles of one of them. */
export function allSlots({ dataRequirements }: TemplateConfig): TemplateSlot[] {
  return [...dataRequirements.requiredSlots, ...dataRequirements.alternativeSlots, ...dataRequirements.optionalSlots];
}

/** The roles that a figure uses with these columns. */
export function usedSlots({ dataRequirements }: TemplateConfig, mappings: Mappings): TemplateSlot[] {
  const { requiredSlots, alternativeSlots, optionalSlots } = dataRequirements;
  return [...(isComplete(alternativeSlots, mappings) ? alternativeSlots : requiredSlots), ...optionalSlots];
}

/** Keeps the suggested columns of only one kind of table. */
export function keepOneTable({ dataRequirements }: TemplateConfig, mappings: Mappings): Mappings {
  const { requiredSlots, alternativeSlots } = dataRequirements;
  if (alternativeSlots.length === 0) return mappings;
  const isSecond = !isComplete(requiredSlots, mappings) && isComplete(alternativeSlots, mappings);
  return without(mappings, isSecond ? requiredSlots : alternativeSlots);
}

/** The roles of the other kind of table. The list is empty for a role that both kinds share. */
function otherTable({ dataRequirements: { requiredSlots, alternativeSlots } }: TemplateConfig, slot: string): TemplateSlot[] {
  if (isIn(alternativeSlots, slot)) return requiredSlots;
  return isIn(requiredSlots, slot) ? alternativeSlots : [];
}

/** The chart with only the roles that still need a suggestion. When the user already chose a column for one kind of table, the roles of the other kind are gone. */
export function keepOpenSlots(template: TemplateConfig, chosen: Mappings): TemplateConfig {
  const { requiredSlots, alternativeSlots, optionalSlots } = template.dataRequirements;
  const isStarted = (slots: TemplateSlot[]) => slots.some(({ name }) => chosen[name]);
  const openOf = (slots: TemplateSlot[]) => slots.filter(({ name }) => !(name in chosen));
  const [first, second] = isStarted(alternativeSlots) ? [alternativeSlots, []] : [requiredSlots, isStarted(requiredSlots) ? [] : alternativeSlots];
  return { ...template, dataRequirements: { ...template.dataRequirements, requiredSlots: openOf(first), alternativeSlots: openOf(second), optionalSlots: openOf(optionalSlots) } };
}

/** Sets the column of a role. A column for one kind of table clears the roles of the other kind. */
export function chooseColumn(template: TemplateConfig | undefined, mappings: Mappings, slot: string, column: string): Mappings {
  const other = template ? otherTable(template, slot) : [];
  const cleared = column ? Object.fromEntries(other.map(({ name }) => [name, ''])) : {};
  return { ...mappings, ...cleared, [slot]: column };
}
