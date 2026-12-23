import { describe, it, expect } from 'vitest';
import { detectPii } from '../detector';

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
});
