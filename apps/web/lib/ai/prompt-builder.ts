import type { ColumnProfile } from '../parser/types';

export function buildMetadataPrompt(columns: ColumnProfile[], rowCount: number, fileName?: string): string {
  const columnSummaries = columns.map(col => {
    let summary = `- ${col.name} (${col.inferredType})`;
    if (col.inferredType === 'numerical') {
      summary += `: min=${col.min ?? 'N/A'}, max=${col.max ?? 'N/A'}, mean=${col.mean ?? 'N/A'}`;
    } else if (col.uniqueCount !== undefined) {
      summary += `: ${col.uniqueCount} unique values`;
    }
    return summary;
  }).join('\n');

  return `
You are an expert scientific data visualization recommender.
Based strictly on the following dataset metadata (ZERO individual rows are included), suggest the best figure templates and mappings.

Dataset context:
- File name: ${fileName || 'Unknown'}
- Row count: ${rowCount}

Columns:
${columnSummaries}

Provide recommendations in JSON format conforming to the expected schema.
`;
}

export function buildFullAnalysisPrompt(headers: string[], rows: unknown[][], columns: ColumnProfile[]): string {
  const columnSummaries = columns.map(col => `- ${col.name} (${col.inferredType})`).join('\n');
  const sampleData = rows.slice(0, 50).map(row => JSON.stringify(row)).join('\n');

  return `
You are an expert bioinformatician and data scientist.
Analyze the following PII-stripped data sample and structural metadata to discover patterns, statistical observations, biological interpretations, and a manuscript figure suite.

Metadata:
Columns:
${columnSummaries}

Sample Data (up to 50 rows):
${sampleData}

Please return the full analysis result as a structured JSON object.
`;
}
