import { expect, it } from 'vitest';
import { TemplateRegistry } from '@/lib/templates/registry';
import { columnRoles } from '../column-roles';

it('knows the columns of a ROC curve that is calculated from scores', () => {
  const roles = columnRoles(TemplateRegistry.getById('roc-curve'), { fpr: '', tpr: '', score: 'risk', outcome: 'result', group: 'model' });
  expect([...roles].map(([column, { kind, label, isRequired }]) => [column, kind, label, isRequired])).toEqual([
    ['model', 'other', 'Model', false], ['risk', 'x', 'Score', true], ['result', 'y', 'True Result', true],
  ]);
});
