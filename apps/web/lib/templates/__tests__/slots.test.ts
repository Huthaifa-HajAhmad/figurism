import { describe, expect, it } from 'vitest';
import { completeMappings, matchByName } from '../column-matching';
import { TemplateRegistry } from '../registry';
import { chooseColumn, usedSlots } from '../slots';

const roc = TemplateRegistry.getById('roc-curve')!;
const rates = { fpr: 'fpr', tpr: 'tpr', group: 'model' };
const scores = { score: 'risk_score', outcome: 'diagnosis', group: 'model' };
const column = (name: string, inferredType: 'numerical' | 'categorical') => ({ name, inferredType });
const scoreTable = [column('risk_score', 'numerical'), column('diagnosis', 'categorical'), column('model', 'categorical')];

describe('a chart that accepts two kinds of tables', () => {
  it('finds the columns of either table', () => {
    expect(matchByName(roc, Object.values(rates).map((name) => ({ name })))).toEqual(rates);
    expect(matchByName(roc, scoreTable)).toEqual(scores);
  });

  it('suggests only one kind of table, also when the rates stand next to their cutoffs', () => {
    const columns = ['fpr', 'tpr', 'score', 'outcome'].map((name) => ({ name }));
    expect(matchByName(roc, columns)).toEqual({ fpr: 'fpr', tpr: 'tpr' });
  });

  it('clears the columns of the other table when the user chooses one', () => {
    const chosen = chooseColumn(roc, rates, 'score', 'risk_score');
    expect(chosen).toEqual({ fpr: '', tpr: '', score: 'risk_score', group: 'model' });
    expect(completeMappings(roc, [...scoreTable, column('fpr', 'numerical')], chosen)).toMatchObject({ fpr: '', tpr: '' });
  });

  it('keeps the kind of table of a figure that was saved without the roles of the other kind', () => {
    const columns = [column('false_pos', 'numerical'), column('true_pos', 'numerical'), ...scoreTable];
    const saved = { fpr: 'false_pos', tpr: 'true_pos' };
    expect(completeMappings(roc, columns, saved)).toEqual({ ...saved, group: 'model' });
    const both = [column('fpr', 'numerical'), column('tpr', 'numerical'), ...scoreTable];
    expect(completeMappings(roc, both, { score: 'risk_score', outcome: 'diagnosis' })).toEqual(scores);
  });

  it('is not suggested first for a general score with labels', () => {
    const columns = [column('label', 'categorical'), column('score', 'numerical'), column('group', 'categorical')];
    expect(TemplateRegistry.getCompatible(columns as never)[0].template.id).not.toBe('roc-curve');
  });

  it('clears nothing for a shared role or when the user removes a column', () => {
    expect(chooseColumn(roc, rates, 'group', 'x')).toEqual({ ...rates, group: 'x' });
    expect(chooseColumn(roc, rates, 'score', '')).toEqual({ ...rates, score: '' });
  });

  it('knows the roles that the chart uses', () => {
    expect(usedSlots(roc, rates).map(({ name }) => name)).toEqual(['fpr', 'tpr', 'group']);
    expect(usedSlots(roc, scores).map(({ name }) => name)).toEqual(['score', 'outcome', 'group']);
  });

  it('is the first suggestion for a table with a score and a diagnosis', () => {
    const [first] = TemplateRegistry.getCompatible(scoreTable as never);
    expect(first).toMatchObject({ template: { id: 'roc-curve' }, mappings: scores });
  });
});
