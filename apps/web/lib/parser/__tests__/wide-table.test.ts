import { describe, expect, it } from 'vitest';
import { TemplateRegistry } from '@/lib/templates/registry';
import { parseText } from '../csv-parser';
import type { ParsedData } from '../types';
import { countDroppedCells, findWideColumns, startReshape, stemsOf, toLongTable } from '../wide-table';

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
  });

  it('chooses names that the table does not have yet', () => {
    const table = parseText('sample,value,Aa,Bb,Cc,Dd\ns,x,1,2,3,4\nt,y,2,3,4,5');
    const choice = startReshape(table);
    expect(new Set([...table.headers, choice.nameColumn, choice.valueColumn]).size).toBe(8);
  });

  it('gives a table for which fitting charts are recommended', () => {
    const best = (table: ParsedData) => TemplateRegistry.getCompatible(toLongTable(table, startReshape(table)).columns).slice(0, 4).map(({ template }) => template.id);
    expect(best(genes)[0]).toBe('heatmap');
    expect(best(groups)).toEqual(expect.arrayContaining(['bar-chart', 'box-plot', 'violin-plot']));
  });
});
