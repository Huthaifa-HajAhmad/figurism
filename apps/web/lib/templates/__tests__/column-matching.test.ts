import { expect, it } from 'vitest';
import { suggestMappings } from '../column-matching';
import { TemplateRegistry } from '../registry';
import { inferColumnTypes } from '../../parser/column-inference';
import { getTemplateDefaultData } from '../../sample-data/template-defaults';

const suggest = (templateId: string, headers: string[]) =>
  suggestMappings(TemplateRegistry.getById(templateId)!, headers.map((name) => ({ name })));

it('prefers an exact name over a name that merely contains the hint', () => {
  expect(suggest('pedigree-tree', ['paternalId', 'maternalId', 'individualId', 'sex', 'affected'])).toEqual({
    individualId: 'individualId',
    paternalId: 'paternalId',
    maternalId: 'maternalId',
    sex: 'sex',
    affected: 'affected',
  });
});

it('does not take short hints out of the middle of longer words', () => {
  // "or" (odds ratio) is inside "cohort", "age" is inside "percentage".
  expect(suggest('forest-plot', ['cohort', 'or', 'ciLower', 'ciUpper'])).toEqual({
    study: 'cohort',
    effect: 'or',
    ci_lower: 'ciLower',
    ci_upper: 'ciUpper',
  });
  expect(suggest('pedigree-tree', ['percentage'])).toEqual({});
});

it('never puts one column in two places', () => {
  const used = Object.values(suggest('composition-breakdown', ['cohort', 'consequence', 'count']));
  expect(new Set(used).size).toBe(used.length);
});

it('skips a column whose type does not fit', () => {
  const columns = [
    { name: 'value', inferredType: 'text' as const },
    { name: 'score', inferredType: 'numerical' as const },
    { name: 'group', inferredType: 'categorical' as const },
  ];
  expect(suggestMappings(TemplateRegistry.getById('violin-plot')!, columns)).toEqual({ group: 'group', value: 'score' });
});

it.each(TemplateRegistry.getAll().map((template) => [template.id, template] as const))(
  'the built-in example for %s fills every required slot',
  (id, template) => {
    const data = getTemplateDefaultData(id);
    const headers = Object.keys(data[0]);
    const columns = inferColumnTypes(headers, data.map((row) => headers.map((header) => row[header])));
    const mappings = suggestMappings(template, columns);
    for (const slot of template.dataRequirements.requiredSlots) {
      expect(mappings, `slot "${slot.name}"`).toHaveProperty(slot.name);
    }
  }
);
