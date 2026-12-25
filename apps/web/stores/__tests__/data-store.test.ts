import { readFileSync } from 'node:fs';
import path from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useDataStore } from '../data-store';
import { parseText } from '@/lib/parser/csv-parser';
import { getSampleDatasetContent, sampleDatasets } from '@/lib/sample-data/samples';

const csv = `patient_name,dob,email,score
Jane Doe,1980-01-01,jane@hospital.org,1
John Roe,1990-01-01,john@hospital.org,2`;

const load = (text: string) => useDataStore.getState().loadData(parseText(text));
const everythingStored = () => JSON.stringify(useDataStore.getState());

beforeEach(() => {
  useDataStore.getState().resetData();
  // The browser asks the web server for sample files. In the tests they are read from the folder.
  vi.stubGlobal('fetch', async (url: string) =>
    new Response(readFileSync(path.resolve(__dirname, '../../public', `.${url}`), 'utf8'))
  );
});

it('leaves no personal value anywhere in the store after stripping', () => {
  load(csv);
  expect(everythingStored()).toContain('Jane Doe');

  useDataStore.getState().applyPiiStripping();

  for (const secret of ['Jane Doe', 'jane@hospital.org', '1980-01-01']) {
    expect(everythingStored()).not.toContain(secret);
  }
});

it('describes the stripped data, so column names in the preview and the chart agree', () => {
  load(csv);
  useDataStore.getState().applyPiiStripping();
  const { headers, columns } = useDataStore.getState().parsedData!;
  expect(columns.map((column) => column.name)).toEqual(headers);
  expect(columns[1]).toMatchObject({ name: 'dob_AGE_TODAY', inferredType: 'numerical' });
});

it('strips only the columns the user left selected, and then does not claim that all data is clean', () => {
  load(csv);
  const { piiScanResult, applyPiiStripping } = useDataStore.getState();
  applyPiiStripping(piiScanResult!.matches.filter((match) => match.columnName === 'email'));

  const { parsedData, isPiiStripped } = useDataStore.getState();
  expect(parsedData!.rows[0]).toEqual(['Jane Doe', '1980-01-01', '', 1]);
  expect(isPiiStripped).toBe(false);
});

it('keeps a column type the user chose for a column without personal data', () => {
  load(csv);
  useDataStore.getState().updateColumnType(3, 'categorical');
  useDataStore.getState().applyPiiStripping();
  expect(useDataStore.getState().parsedData!.columns[3].inferredType).toBe('categorical');
});

it('finds personal data in the text of a family drawing, and removes it on request', () => {
  load(JSON.stringify({
    export_type: 'pedigree',
    canvas_data: {
      nodes: [{ id: 'I-1', type: 'male', x: 1, y: 1 }],
      edges: [],
      annotations: [{ id: 'a', nodeId: 'I-1', text: 'jane@hospital.org' }],
    },
  }));
  expect(useDataStore.getState().piiScanResult?.matches.map((match) => match.piiType)).toEqual(['EMAIL']);

  useDataStore.getState().applyPiiStripping();
  expect(everythingStored()).not.toContain('jane@hospital.org');
});

describe('an Excel file with several sheets', () => {
  const sheet = (sheetName: string, text: string) => ({ ...parseText(text), sheetName });
  const open = (index: number) => {
    const { sheets, loadData } = useDataStore.getState();
    loadData(sheets[index], sheets);
  };

  beforeEach(() => {
    const sheets = [sheet('People', csv), sheet('Doses', 'dose\n1')];
    useDataStore.getState().loadData(sheets[0], sheets);
  });

  it('does not bring back removed values when the user changes the sheet', () => {
    useDataStore.getState().applyPiiStripping();
    open(1);
    open(0);
    expect(useDataStore.getState().parsedData!.rows[0][0]).toBe('SUBJECT_001');
    expect(useDataStore.getState().piiScanResult).toBeNull();
    expect(everythingStored()).not.toContain('Jane Doe');
  });

  it('remembers the decision to keep the values, and a column type', () => {
    useDataStore.getState().keepPersonalData();
    useDataStore.getState().updateColumnType(3, 'categorical');
    open(1);
    open(0);
    expect(useDataStore.getState().piiScanResult).toBeNull();
    expect(useDataStore.getState().parsedData!.columns[3].inferredType).toBe('categorical');
  });
});

describe('opening a saved figure', () => {
  const open = (text: string, isPersonalDataReviewed: boolean) =>
    useDataStore.getState().loadData({ ...parseText(text), isPersonalDataReviewed });

  it('forgets the findings of the table that was open before', () => {
    load(csv);
    open('group,score\na,1', false);
    expect(useDataStore.getState().piiScanResult).toBeNull();
  });

  it('asks again only when the user has not decided yet', () => {
    open(csv, true);
    expect(useDataStore.getState().piiScanResult).toBeNull();
    open(csv, false);
    expect(useDataStore.getState().piiScanResult?.matches).toHaveLength(3);
  });
});

it('refuses a table without rows, because the editor would show example data in its place', () => {
  load('patient,score');
  const { parsedData, error } = useDataStore.getState();
  expect(parsedData).toBeNull();
  expect(error).toMatch(/no rows/);
});

it.each(sampleDatasets.map((sample) => [sample.id, sample] as const))(
  'sample "%s" has the number of rows it promises',
  async (id, sample) => {
    expect(parseText(await getSampleDatasetContent(id)).rowCount).toBe(sample.rowCount);
  }
);

it('also removes personal data from messages, column names and the texts of a drawing', () => {
  const { loadData, applyPiiStripping } = useDataStore.getState();
  const message = 'Column "dob": Excel stored A2 as a date (1982-02-18).';
  loadData({ ...parseText('dob,x\n1982-02-18,1'), parseErrors: [{ row: -1, message }, { row: -1, message: 'This sheet is hidden in Excel.' }] });
  applyPiiStripping();
  expect(useDataStore.getState().parsedData!.parseErrors.map((error) => error.message)).toEqual(['This sheet is hidden in Excel.']);

  loadData(parseText('Gene,Jane Doe,John Smith\nTP53,1,2'));
  const replaced = applyPiiStripping();
  expect(replaced.get('Jane Doe')).toBe('SUBJECT_001');
  expect(JSON.stringify(useDataStore.getState())).not.toContain('Jane');

  const node = { id: 'I-1', type: 'male' as const, x: 1, y: 1, insideText: 'Jane Doe' };
  loadData({ ...parseText('individualId,x\nI-1,1'), canvasData: { nodes: [node], edges: [] } as never });
  expect(applyPiiStripping().get('Jane Doe')).toBeNull();
});

it('removes the messages that repeat a column name', () => {
  const { loadData, applyPiiStripping } = useDataStore.getState();
  loadData(parseText('Gene,Jane Doe,Jane Doe,John Smith\nTP53,1,2,3'));
  expect(JSON.stringify(useDataStore.getState().parsedData!.parseErrors)).toContain('Jane Doe_1');
  applyPiiStripping();
  expect(JSON.stringify(useDataStore.getState())).not.toContain('Jane');
});
