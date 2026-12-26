import { describe, it, expect } from 'vitest';
import { detectPii } from '../detector';
import { COLUMN_NAMES } from '../person-names';

describe('PII Detector', () => {
  it('detects PII by column name alone', () => {
    const headers = ['id', 'patient_name', 'value'];
    const rows = [[1, 'John Doe', 10], [2, 'Jane Doe', 20]];
    const result = detectPii(headers, rows);

    expect(result.hasPii).toBe(true);
    expect(result.matches).toHaveLength(1);
    expect(result.matches[0].columnName).toBe('patient_name');
    expect(result.matches[0].piiType).toBe('NAME');
    expect(result.matches[0].confidence).toBeGreaterThanOrEqual(0.8);
    expect(result.matches[0].recommendation).toBe('replace');
  });

  it('detects PII by value pattern in unnamed column', () => {
    const headers = ['id', 'col2', 'val'];
    const rows = [[1, 'test@example.com', 10], [2, 'admin@domain.org', 20]];
    const result = detectPii(headers, rows);

    expect(result.hasPii).toBe(true);
    expect(result.matches).toHaveLength(1);
    expect(result.matches[0].columnName).toBe('col2');
    expect(result.matches[0].piiType).toBe('EMAIL');
    expect(result.matches[0].confidence).toBeGreaterThanOrEqual(0.7);
    expect(result.matches[0].detectionMethod).toBe('value_pattern');
  });

  it('detects both column name and value with high confidence', () => {
    const headers = ['email_address'];
    const rows = [['user@example.com'], ['test@test.com']];
    const result = detectPii(headers, rows);

    expect(result.hasPii).toBe(true);
    expect(result.matches[0].confidence).toBe(0.95);
    expect(result.matches[0].detectionMethod).toBe('both');
  });

  it('finds no PII in clean scientific data', () => {
    const headers = ['gene_symbol', 'log2FC', 'pvalue'];
    const rows = [['BRCA1', 2.5, 0.001], ['TP53', -1.2, 0.05]];
    const result = detectPii(headers, rows);

    expect(result.hasPii).toBe(false);
    expect(result.matches).toHaveLength(0);
  });

  it('flags FREE_TEXT columns for review instead of auto-processing', () => {
    const headers = ['clinical_notes'];
    const rows = [['Patient presents with mild headache and fever. Prescribed rest.']];
    const result = detectPii(headers, rows);

    expect(result.hasPii).toBe(true);
    expect(result.matches[0].piiType).toBe('FREE_TEXT');
    expect(result.matches[0].recommendation).toBe('flag_for_review');
  });

  it('tracks scan duration', () => {
    const result = detectPii(['id'], [[1]]);
    expect(typeof result.scanDurationMs).toBe('number');
    expect(result.scanDurationMs).toBeGreaterThanOrEqual(0);
  });

  it('handles empty data', () => {
    const result = detectPii([], []);
    expect(result.hasPii).toBe(false);
    expect(result.scannedColumns).toBe(0);
    expect(result.scannedRows).toBe(0);
  });

  it('ignores all-null columns gracefully without error', () => {
    const result = detectPii(['col1'], [[null], [undefined], ['']]);
    expect(result.hasPii).toBe(false);
  });

  describe('scientific columns that only look like personal data', () => {
    it.each([
      ['phenotype', ['Affected', 'Unaffected', 'Unaffected']],
      ['ethnicity', ['European', 'African', 'Asian']],
      ['inheritance_mode', ['Autosomal Dominant', 'Autosomal Recessive']],
      ['rsid', ['rs34355', 'rs428350', 'rs12345678']],
      ['position', [91534298, 105716180, 21012529]],
      ['read_count', [1234567890, 2345678901]],
      ['disease_state', ['Control', 'Treated']],
      ['name', ['cell cycle', 'breast cancer', 'heart failure']],
      ['name', ['BRCA1', 'TP53', 'JUN', 'KIT']],
      ['doctor_visits', [3, 5, 2]],
      ['doctor', ['yes', 'no', 'yes']],
      ['date_of_diagnosis', [2019, 2020]],
      ['days_to_death', [25000, 31000]],
      ['deaths', [25000, 31000]],
      ['died', ['yes', 'no']],
      ['update', ['1.2.10', '1.3.10']],
      ['sequence', ['ACGTACGTACGTACGTACGTACGTACGTACGTACGTACGTACGT']],
    ])('does not flag %s', (header, values) => {
      expect(detectPii([header], values.map((value) => [value])).matches).toEqual([]);
    });
  });

  it('does not take the groups of a study for names, even when the table is about people', () => {
    const rows = [['control', 40], ['control', 51], ['treated', 38], ['treated', 45], ['control', 60]];
    expect(detectPii(['name', 'age'], rows).matches).toEqual([]);
  });

  describe('personal data in less obvious places', () => {
    it('finds a single e-mail address far down in a long table', () => {
      const rows: unknown[][] = Array.from({ length: 500 }, () => ['ok']);
      rows[450] = ['jane@hospital.org'];
      expect(detectPii(['status'], rows).matches[0]?.piiType).toBe('EMAIL');
    });

    it.each([
      ['patient_dob', 'DATE_OF_BIRTH', '1980-05-01'],
      ['contactEmail', 'EMAIL', 'a@b.org'],
      ['home_address', 'ADDRESS', '1 Main Street'],
      ['clinicalNotes', 'FREE_TEXT', 'ok'],
    ])('understands the column name %s', (header, type, value) => {
      expect(detectPii([header], [[value]]).matches[0]?.piiType).toBe(type);
    });

    it.each(['name', 'participant', 'label'])('finds person names in a column called %s', (header) => {
      const rows = [['Jane Doe'], ["Liam O'Brien"], ['José Álvarez']];
      expect(detectPii([header], rows).matches[0]?.piiType).toBe('NAME');
    });

    it.each([
      ['in a table about people', ['Name', 'sex'], [['ann', 'f'], ['liam', 'm'], ['zoltan', 'm']]],
      ['with common first names', ['name', 'score'], [['jane doe', 1], ['doe, john', 2], ['xiu li', 3]]],
      ['of doctors', ['doctor'], [['Dr. Ann Lee'], ['Prof. Tim Fox']]],
      ['of doctors in small letters', ['treating_physician'], [['anna schmidt'], ['peter novak']]],
      ['with a title in any column', ['seen_by'], [['Dr. Lee'], ['Dr. Fox']]],
      ['that repeat, because a doctor sees many patients', ['treating_physician'], [['anna schmidt'], ['peter novak'], ['anna schmidt'], ['peter novak'], ['anna schmidt']]],
      ['with a title in capital or small letters', ['seen_by'], [['DR. LEE'], ['dr. ann lee']]],
      ['with a title and a degree', ['seen_by'], [['Prof. Tim Fox, PhD']]],
      ['with a title and a small word', ['seen_by'], [['Dr. van der Berg']]],
    ])('finds person names %s', (_, headers, rows) => {
      expect(detectPii(headers, rows).matches.map(({ columnIndex, piiType }) => [columnIndex, piiType])).toEqual([[0, 'NAME']]);
    });

    it.each([
      ['date_of_death', '12.03.98'], ['DiagnosisDate', '3/2019'], ['death date', '28 Feb 2019'], ['date of diagnosis', 'March 2019'],
      ['dod', '12/3/19'], ['diagnosed', '2019-03'], ['date_of_surgery', 43525],
    ])('finds dates in the column %s with values such as %s', (header, value) => {
      expect(detectPii([header], [[value]]).matches[0]?.piiType).toBe('DATE');
    });

    it('treats other dates as dates, not as dates of birth', () => {
      expect(detectPii(['admitted'], [['2024-02-01'], ['2024-03-05']]).matches[0]?.piiType).toBe('DATE');
    });

    it('recognizes dates that the CSV reader already turned into Date objects', () => {
      expect(detectPii(['admitted'], [[new Date('2024-02-01T10:00:00Z')]]).matches[0]?.piiType).toBe('DATE');
    });
  });
});

it.each(['Sepsis 12', 'Marfan 19', 'Febrile 02', 'Decubitus 04'])('does not take the diagnosis "%s" for a month', (diagnosis) => {
  expect(detectPii(['diagnosis'], [[diagnosis], ['Diabetes'], ['Asthma']]).matches).toEqual([]);
});

it.each(['Sept 2019', '3 March 2019', 'Januar 2019', 'Dec 98'])('finds the date "%s"', (date) => {
  expect(detectPii(['diagnosis'], [[date]]).matches).toMatchObject([{ piiType: 'DATE' }]);
});

const typesOf = (headers: string[], rows: unknown[][]) => detectPii(headers, rows).matches.map(({ piiType }) => piiType);

it.each([
  ['addr_info', 'Hauptstraße 12'], ['addr_info', 'Am Alten Weg 3a'], ['addr_info', 'Rue de la Paix 15'], ['addr_info', '123 Oak Dr'], ['addr_info', '123 Müller Street'],
])('finds the address in the column %s: "%s"', (header, value) => {
  expect(typesOf([header], [[value]])).toEqual(['ADDRESS']);
});

it.each(['030 12345678', '020 7946 0958', '06 12 34 56 78', '030/1234567'])('finds the phone number "%s" without a country code', (value) => {
  expect(typesOf(['reach'], [[value]])).toEqual(['PHONE']);
});

it.each([['onset', '12 Feb 1980'], ['collected', '12/03/98'], ['last_visit', '3/2019'], ['enrolled', '2019-03']])('finds dates in the column %s with values such as %s', (header, value) => {
  expect(typesOf([header], [[value]])).toEqual(['DATE']);
});

it.each([['d_o_b', '12/03/98'], ['born', '1980']])('knows that the column %s holds birth dates', (header, value) => {
  expect(typesOf([header], [[value]])).toEqual(['DATE_OF_BIRTH']);
});

it('finds names that begin with a small word', () => {
  expect(typesOf(['contact'], [['van der Berg, Jan'], ['de Vries, Anna']])).toEqual(['NAME']);
});

it.each([
  ['dose', ['0 1 0 1', '0.5 mg']], ['ratio', ['12/345', '8/310']], ['arm', ['2 Way', '3 Way']], ['plate', ['Via 2', 'Platz']],
  ['onset', ['early', 'late']], ['sample_id', ['0012-34567', '00123']], ['diagnosis', ['Charcot Marie Tooth', 'Martin Bell syndrome']], ['region', ['5 prime UTR', '3 prime UTR']],
])('does not take the values of %s for a person, an address, a phone number or a date', (header, values) => {
  expect(typesOf([header], values.map((value) => [value]))).toEqual([]);
});

it('chooses the kind of data that must be removed when a column holds several kinds', () => {
  expect(typesOf(['info'], [['2024-01-15'], ['alice@example.org'], ['2024-02-01']])).toEqual(['EMAIL']);
});

it('leaves the names of pathways alone, but asks about descriptions of people', () => {
  const long = 'negative regulation of transcription by RNA polymerase II in cells';
  expect(typesOf(['Description', 'GeneRatio', 'p.adjust'], [['DNA repair', '8/100', 0.02], [long, '9/100', 0.01]])).toEqual([]);
  expect(typesOf(['patient', 'Description'], [[1, 'lives alone']])).toEqual(['FREE_TEXT']);
  expect(typesOf(['Description'], [['The patient came with her brother to the clinic in May']])).toEqual(['FREE_TEXT']);
});

describe('names of people as column names', () => {
  it('are found before and after the table gets a new shape', () => {
    const [match] = detectPii(['Gene', 'Jane Doe', 'John Smith'], [['TP53', 1, 2]]).matches;
    expect(match).toMatchObject({ columnIndex: COLUMN_NAMES, piiType: 'NAME', sampleMatches: ['Jane Doe', 'John Smith'] });
    expect(typesOf(['Gene', 'sample', 'value'], [['TP53', 'Jane Doe', 1], ['TP53', 'John Smith', 2]])).toEqual(['NAME']);
  });

  it('are not confused with other column names', () => {
    expect(typesOf(['Mark Intensity', 'Tumor Size', 'Cell Line', 'Drug A'], [[1, 2, 'x', 3]])).toEqual([]);
    expect(typesOf(['sample', 'x'], [['Control A', 1], ['Drug B', 2]])).toEqual([]);
  });

  it('are found when one is an e-mail address', () => {
    expect(typesOf(['Gene', 'ann@x.org'], [['TP53', 1]])).toEqual(['NAME']);
  });
});

const kindsOf = (header: string, ...cells: string[]) => detectPii([header], cells.map((cell) => [cell])).matches.map(({ piiType }) => piiType);

it.each([
  ['route', 'via oral 10 mg'], ['route', 'via IV 5 mg'], ['route', 'Via IV 5 mg'], ['route', 'via tail vein 2'], ['gel', '1 control lane'], ['gel', '3 sample lane'],
  ['bins', '01 02 03 04'], ['bins', '02 03 2024 12'], ['day', '01-02-2020'], ['code', '05-12345'],
])('leaves research values alone: %s "%s"', (header, cell) => {
  expect(kindsOf(header, cell)).not.toContain('ADDRESS');
  expect(kindsOf(header, cell)).not.toContain('PHONE');
});

it.each([
  ['reach', '030-12345678', 'PHONE'], ['reach', '020-7946-0958', 'PHONE'], ['reach', '06-12345678', 'PHONE'], ['reach', '01 23 45 67 89', 'PHONE'],
  ['place', '221B Baker St', 'ADDRESS'], ['place', '123 Oak Dr Apt 4', 'ADDRESS'], ['place', 'Hauptstraße 12 Berlin', 'ADDRESS'], ['place', '12 Oak Lane, Springfield', 'ADDRESS'],
  ['place', 'Via Roma 12', 'ADDRESS'], ['place', 'rue de la Paix 12', 'ADDRESS'],
])('finds contact data in any column: %s "%s"', (header, cell, kind) => {
  expect(kindsOf(header, cell)).toEqual([kind]);
});

it.each([
  ['cohort', 'Jan Control', 'Jan Treated', 'Feb Control', 'Feb Treated'], ['group', 'Kim WT', 'Kim KO'], ['group', 'Mark Low', 'Mark High'],
])('does not take the groups of an experiment for people: %s', (header, ...cells) => {
  expect(kindsOf(header, ...cells)).toEqual([]);
});

it.each([
  [['Gene', 'Mark Intensity', 'Mark Area', 'Tumor Size', 'Cell Count']],
  [['Gene', 'Jan Baseline', 'Jan Followup', 'Feb Baseline', 'Feb Followup']],
  [['Gene', 'Kim Score', 'Kim Score_1']],
])('does not take measurements for people: %s', (headers) => {
  expect(detectPii(headers, []).matches).toEqual([]);
});

it.each(['sample', 'sample_id', 'sampleName'])('finds patients in the column "%s"', (header) => {
  expect(kindsOf(header, 'Jane Doe', 'John Smith')).toEqual(['NAME']);
  expect(kindsOf(header, 'S001', 'TCGA-A1-A0SB')).toEqual([]);
});

it('finds an e-mail address with spaces around it in a column name', () => {
  expect(detectPii(['Gene', ' ann@x.org '], []).hasPii).toBe(true);
});

it.each([
  [['Gene', 'Jan Dose', 'Jan Batch', 'Feb Dose', 'Feb Batch']],
  [['Gene', 'Mark Signal', 'Mark Value', 'Peak Signal', 'Peak Value']],
])('finds no people in the measurements %j', (headers) => {
  expect(detectPii(headers, [['TP53', 1, 2, 3, 4]]).matches).toEqual([]);
});

it('finds no people in the names of batches', () => {
  expect(detectPii(['cohort', 'crp'], [['Jan Batch', 1], ['Feb Batch', 2], ['Jan Dose', 3], ['Feb Dose', 4]]).matches).toEqual([]);
});

it('finds only the people when measurements stand beside them', () => {
  const [match] = detectPii(['Gene', 'Fold Change', 'Gene Expression', 'Jane Doe', 'John Smith'], [['TP53', 1, 2, 3, 4]]).matches;
  expect(match.sampleMatches).toEqual(['Jane Doe', 'John Smith']);
});

it('finds a phone number with its area code in brackets', () => {
  expect(detectPii(['reach'], [['(030) 12345678']]).matches.map(({ piiType }) => piiType)).toEqual(['PHONE']);
});
