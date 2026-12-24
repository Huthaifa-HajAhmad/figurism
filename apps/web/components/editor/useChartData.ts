import { useMemo } from 'react';
import { inferColumnTypes } from '@/lib/parser/column-inference';
import { recordsToRows, rowsToRecords } from '@/lib/parser/records';
import type { ParsedData } from '@/lib/parser/types';
import { getTemplateDefaultData } from '@/lib/sample-data/template-defaults';

/** The table that the chart draws: the user's data, or the example data of the chart type. */
export function useChartData(parsedData: ParsedData | null, chartType: string) {
  return useMemo(() => {
    if (parsedData && parsedData.headers.length > 0 && parsedData.rows.length > 0) {
      const { headers, rows, columns } = parsedData;
      return { headers, rows, columns, records: rowsToRecords(headers, rows), isExample: false };
    }
    const records = getTemplateDefaultData(chartType);
    const { headers, rows } = recordsToRows(records);
    return { headers, rows, columns: inferColumnTypes(headers, rows), records, isExample: true };
  }, [parsedData, chartType]);
}
