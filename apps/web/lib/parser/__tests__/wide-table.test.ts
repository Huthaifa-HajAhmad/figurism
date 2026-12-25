import { describe, expect, it } from 'vitest';
import { suggestFigures } from '@/lib/templates/suggest-figures';
import { parseText } from '../csv-parser';
import type { ParsedData } from '../types';
import { countDroppedCells, findReshapeProblem, findWideColumns, firstRows, startReshape, stemsOf, toLongTable } from '../wide-table';

const names = (table: ParsedData) => findWideColumns(table).map((index) => table.headers[index]);
const groups = parseText('Control,Drug A,Drug B\n1,4,7\n2,5,8\n3,,9');
const genes = parseText('gene,length,Control_1,Control_2,Drug_1,Drug_2\nTP53,393,1,2,5,6\nBRCA1,1863,3,,7,8');

describe('findWideColumns', () => {
  it('finds one column for each group, sample or time', () => {
    expect(names(groups)).toEqual(['Control', 'Drug A', 'Drug B']);
    expect(names(genes)).toEqual(['Control_1', 'Control_2', 'Drug_1', 'Drug_2']);
    expect(names(parseText('0,24,48\n1,2,3\n2,3,4'))).toEqual(['0', '24', '48']);
  });

  it.each([
    ['gene,Score_A,Score_B\nx,1,2\ny,3,4', ['Score_A', 'Score_B']],
    ['gene,Year 2020,Year 2021\nx,1,2\ny,3,4', ['Year 2020', 'Year 2021']],
    ['gene,Control_n,Drug_n\nx,1,2\ny,3,4', ['Control_n', 'Drug_n']],
  ])('knows that a word in several names is the shared measurement: %s', (text, expected) => {
    expect(names(parseText(text))).toEqual(expected);
  });

  it.each(['patient', 'day'])('does not take the column "%s" for a group, because it says what a row is', (first) => {
    expect(names(parseText(`${first},Control,Drug\n1,4,7\n2,5,8`))).toEqual(['Control', 'Drug']);
  });

  it.each([
    'group,value\nA,1\nB,2',
    'gene,log2FoldChange,pvalue,padj\nTP53,1.5,0.01,0.02',
    'study,or,ci_lower,ci_upper\nA,1.5,1.1,2\nB,1.2,0.9,1.6',
    'patient,age,bmi,height,weight\n1,40,22,180,70\n2,50,25,170,72',
    'group,mean,sd,n\nA,1,0.1,5\nB,2,0.2,6',
    'fpr,tpr\n0,0\n0.5,0.8',
    'patient_id,sex,score,marker\n1,m,3,5\n2,f,4,6',
  ])('leaves a table alone whose columns hold different things: %s', (text) => {
    expect(names(parseText(text))).toEqual([]);
  });
});

describe('toLongTable', () => {
  it('gives every value its own row and drops the empty cells below short columns', () => {
    const table = toLongTable(groups, startReshape(groups));
    expect(table.headers).toEqual(['group', 'value']);
    expect(table.rows).toEqual([['Control', 1], ['Drug A', 4], ['Drug B', 7], ['Control', 2], ['Drug A', 5], ['Drug B', 8], ['Control', 3], ['Drug B', 9]]);
    expect(countDroppedCells(groups, startReshape(groups))).toBe(1);
    expect(table.columns.map(({ inferredType }) => inferredType)[1]).toBe('numerical');
  });

  it('repeats the other columns, and keeps an empty cell because it belongs to a gene and a sample', () => {
    const table = toLongTable(genes, startReshape(genes));
    expect(table.headers).toEqual(['gene', 'length', 'sample', 'value']);
    expect(table.rows).toHaveLength(8);
    expect(table.rows[5]).toEqual(['BRCA1', 1863, 'Control_2', null]);
    expect(countDroppedCells(genes, startReshape(genes))).toBe(0);
  });

  it('adds the group of each sample only when the user wants it', () => {
    expect(stemsOf(['Control_1', 'Control_2', 'Drug_1', 'Drug_2'])).toEqual(['Control', 'Drug']);
    const table = toLongTable(genes, { ...startReshape(genes), hasStems: true });
    expect(table.headers).toEqual(['gene', 'length', 'sample', 'group', 'value']);
    expect(table.rows[2]).toEqual(['TP53', 393, 'Drug_1', 'Drug', 5]);
  });

  it('finds no groups in names that only end with a number', () => {
    expect(stemsOf(['BRCA1', 'BRCA2', 'TP53'])).toEqual([]);
    expect(stemsOf(['Day 1', 'Day 2'])).toEqual([]);
    expect(stemsOf(['Control', 'Drug'])).toEqual([]);
    // "0.1" and "0.5" are doses. A group "Dose_0" is not in the table.
    expect(stemsOf(['Dose_0.1', 'Dose_0.5', 'Dose_1.0', 'Dose_2.0'])).toEqual([]);
    expect(stemsOf(['Control.1', 'Control.2', 'Drug.1'])).toEqual(['Control', 'Drug']);
    expect(stemsOf(['Drug2_1', 'Drug2_2', 'Drug3_1'])).toEqual(['Drug2', 'Drug3']);
  });

  it('chooses names that the table does not have yet', () => {
    const table = parseText('sample,value,Aa,Bb,Cc,Dd\ns,x,1,2,3,4\nt,y,2,3,4,5');
    const choice = startReshape(table);
    expect(new Set([...table.headers, choice.nameColumn, choice.valueColumn]).size).toBe(8);
  });

  it('says what is wrong with the choice', () => {
    const choice = startReshape(groups);
    const problem = (table: ParsedData, changes = {}) => findReshapeProblem(table, { ...choice, ...changes });
    expect(problem(groups)).toBe('');
    expect(problem(groups, { nameColumn: ' value' })).toBe('Every column needs a different name.');
    expect(problem(groups, { nameColumn: ' ' })).toBe('Both new columns need a name.');
    const unnamed = { ...groups, headers: [' ', 'A', 'B'] };
    expect(problem(unnamed, { selected: [1, 2] })).toBe('');
    expect(problem({ ...groups, rows: [[null, '', null]] })).toBe('The chosen columns are empty.');
  });

  it('gives no row to a cell with only spaces', () => {
    const spaces = { ...groups, rows: [[1, ' ', 7]] };
    expect(toLongTable(spaces, startReshape(spaces)).rows).toEqual([['Control', 1], ['Drug B', 7]]);
    expect(countDroppedCells(spaces, startReshape(spaces))).toBe(1);
  });

  it('writes the new names without spaces around them', () => {
    const table = toLongTable(genes, { ...startReshape(genes), nameColumn: 'group ', hasStems: true });
    expect(table.headers).toEqual(['gene', 'length', 'group', 'group_2', 'value']);
  });

  it('shows the first rows that have a value', () => {
    const late = { ...groups, rows: [...Array(10).fill([null, null, null]), [1, 2, 3]] };
    expect(firstRows(late, startReshape(late), 2)).toEqual([['Control', 1], ['Drug A', 2]]);
  });

  it('gives a table for which fitting charts are recommended', () => {
    const best = (table: ParsedData) => suggestFigures(toLongTable(table, startReshape(table))).map(({ template }) => template.id);
    expect(best(genes)[0]).toBe('heatmap');
    // No violin: it would draw a smooth shape from 3 values.
    expect(best(groups)).toEqual(['box-plot', 'bar-chart']);
  });
});

it('gives the new column of groups a free name, also beside a name with a space at its end', () => {
  const table = parseText('x\n1');
  const headers = ['group ', 'Control_1', 'Control_2', 'Drug_1', 'Drug_2'];
  const wide = { ...table, headers, rows: [['a', 1, 2, 3, 4]], columns: headers.map((name) => ({ ...table.columns[0], name })) };
  const reshape = { selected: [1, 2, 3, 4], nameColumn: 'sample', valueColumn: 'value', hasStems: true };
  expect(toLongTable(wide, reshape).headers).toContain('group_2');
});
