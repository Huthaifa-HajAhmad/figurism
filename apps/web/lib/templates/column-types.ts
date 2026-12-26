import { MISSING_VALUE } from '../parser/column-inference';
import type { ColumnProfile, ColumnType } from '../parser/types';
import type { TemplateSlot } from './schema';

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

/** "code" is a number that can also be the name of a group, such as 0 and 1. */
export type FreeType = ColumnType | 'code';
const MOST_CODES = 6;

export function freeTypeOf({ inferredType, uniqueCount, sampleValues }: Pick<ColumnProfile, 'inferredType' | 'uniqueCount' | 'sampleValues'>): FreeType {
  if (inferredType !== 'numerical' || uniqueCount > MOST_CODES) return inferredType;
  const known = sampleValues.filter((value) => !MISSING_VALUE.test(String(value).trim()));
  return known.length > 0 && known.every((value) => Number.isInteger(Number(value))) ? 'code' : inferredType;
}

/** True when a column of this type can have the role. */
export const fits = (type: FreeType, { acceptedTypes }: TemplateSlot) =>
  (type === 'code' ? (['numerical', 'categorical'] as const) : [type]).some((possible) => isTypeCompatible(possible, acceptedTypes));
