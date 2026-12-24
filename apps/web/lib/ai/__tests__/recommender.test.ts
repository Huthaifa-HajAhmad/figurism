import { describe, expect, it } from 'vitest';
import type { Row } from '@/lib/charts/values';
import { inferColumnTypes } from '@/lib/parser/column-inference';
import { recordsToRows } from '@/lib/parser/records';
import { getTemplateDefaultData } from '@/lib/sample-data/template-defaults';
import { getQuickRecommendations } from '../recommender';

const recommend = (records: Row[]) => {
  const { headers, rows } = recordsToRows(records);
  return getQuickRecommendations({ headers, rows, columns: inferColumnTypes(headers, rows) });
};

describe('the recommended figures', () => {
  it.each([
    ['pedigree-tree', ['individualId', 'sex', 'affected', 'paternalId']],
    ['mutation-lollipop', ['pos', 'count']],
    ['volcano-plot', ['x', 'y', 'label']],
  ])('puts %s first for its own table, with its columns', (id, roles) => {
    const [first] = recommend(getTemplateDefaultData(id));
    expect(first.templateId).toBe(id);
    for (const role of roles) expect(first.suggestedMappings).toHaveProperty(role);
  });

  it('gives at most three, each with its own reason', () => {
    const rows = ['A', 'B'].flatMap((arm) => Array.from({ length: 12 }, (_, i) => ({ arm, age: 40 + i, crp: i * 1.3 })));
    const found = recommend(rows);
    expect(found.length).toBe(3);
    expect(new Set(found.map(({ rationale }) => rationale)).size).toBe(3);
  });

  it('recommends nothing when there is no data', () => {
    expect(recommend([])).toEqual([]);
  });
});
