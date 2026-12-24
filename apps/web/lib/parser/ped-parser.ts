import { inferColumnTypes } from './column-inference';
import type { ParsedData, ParseError } from './types';

const PED_HEADERS = ['familyId', 'individualId', 'paternalId', 'maternalId', 'sex', 'affected'];
const PED_SEX: Record<string, string> = { '1': 'male', '2': 'female' };
const PED_AFFECTED: Record<string, boolean> = { '1': false, '2': true };
/** What PLINK writes when the phenotype is not known. */
const NO_PHENOTYPE = ['0', '-9', 'NA', '.'];

/** Some files hold a measurement instead, such as a blood pressure. A family tree cannot show it. */
function describeMeasurements(phenotypes: (string | undefined)[]): ParseError[] {
  const others = phenotypes.filter((value): value is string => value !== undefined && !(value in PED_AFFECTED) && !NO_PHENOTYPE.includes(value));
  if (others.length === 0) return [];
  const [count, read] = others.length === 1 ? ['1 phenotype is', 'It is'] : [`${others.length} phenotypes are`, 'They are'];
  return [{ row: -1, message: `${count} not 1 (healthy) or 2 (affected), for example ${others[0]}. ${read} read as unknown.` }];
}

/**
 * Reads a PLINK pedigree file. It has no header row, and its first six columns are always the same:
 * family, person, father, mother, sex (1 = male, 2 = female) and phenotype (1 = healthy, 2 = affected).
 * "0" means that a parent is not in the file. Genotype columns after these six are ignored.
 */
export function parsePedText(text: string, fileName: string): ParsedData {
  const lines = text.split(/\r?\n/).filter((line) => line.trim() !== '' && !line.startsWith('#'));
  const cellsOf = lines.map((line) => line.trim().split(/\s+/, 6));
  const rows = cellsOf.map(([family, person, father, mother, sex, phenotype]): unknown[] => [
    family,
    person,
    father === '0' ? '' : father,
    mother === '0' ? '' : mother,
    PED_SEX[sex] ?? 'unknown',
    PED_AFFECTED[phenotype] ?? null,
  ]);
  return {
    headers: PED_HEADERS,
    rows,
    rowCount: rows.length,
    columns: inferColumnTypes(PED_HEADERS, rows),
    fileName,
    parseErrors: [
      ...describeMeasurements(cellsOf.map((cells) => cells[5])),
      ...cellsOf.flatMap(({ length }, row) => (length < 6 ? [{ row, message: `Expected 6 columns but found ${length}` }] : [])),
    ],
  };
}
