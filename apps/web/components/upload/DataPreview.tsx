'use client';

import React, { useMemo } from 'react';
import { Check } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { buttonClass } from '@/components/ui/Button';
import { Notice } from '@/components/ui/Notice';
import { findParticipants } from '@/lib/table-one/suggest';
import { readTableFacts } from '@/lib/templates/table-facts';
import { useDataStore } from '@/stores/data-store';
import { ColumnTypeEditor } from './ColumnTypeEditor';
import { ReadingOptions } from './ReadingOptions';
import { SheetPicker } from './SheetPicker';
import { TableShape } from './TableShape';
import Link from 'next/link';

export function DataPreview() {
  const { parsedData, isPiiStripped } = useDataStore();

  const participants = useMemo(() => (parsedData ? findParticipants(readTableFacts(parsedData)) : null), [parsedData]);

  if (!parsedData) return null;

  const displayRows = parsedData.rows.slice(0, 50);

  return (
    <div className="mt-8 flex flex-col space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <h2 className="text-h2 font-semibold">Data Preview</h2>
          <SheetPicker />
          <div className="flex gap-2">
            <Badge>{parsedData.rows.length} rows</Badge>
            <Badge>{parsedData.columns.length} columns</Badge>
            {isPiiStripped && (
              <Badge tone="success"><Check className="w-3 h-3" />PII Stripped</Badge>
            )}
          </div>
        </div>
      </div>

      <ReadingOptions />
      <TableShape />

      {parsedData.parseErrors.length > 0 && (
        <Notice tone="warning" role="status">
          <p className="font-medium">Please check your file:</p>
          <ul className="list-disc ml-5">
            {parsedData.parseErrors.slice(0, 5).map((error, index) => (
              <li key={index}>{error.row >= 0 ? `Row ${error.row + 1}: ` : ''}{error.message}</li>
            ))}
          </ul>
          {parsedData.parseErrors.length > 5 && <p>…and {parsedData.parseErrors.length - 5} more messages.</p>}
        </Notice>
      )}

      <div className="border border-border rounded-md overflow-x-auto bg-surface-elevated">
        <table className="w-full text-left border-collapse text-xs">
          <thead className="bg-surface">
            <tr>
              <th className="py-2 px-4 font-medium text-text-secondary w-12 text-center">#</th>
              {parsedData.columns.map((col, idx) => (
                <th key={idx} className="py-2 px-4 min-w-[150px] font-medium">
                  <div className="font-mono">{col.name}</div>
                  <ColumnTypeEditor columnIndex={idx} columnName={col.name} currentType={col.inferredType} />
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border font-mono">
            {displayRows.map((row, rowIdx) => (
              <tr key={rowIdx} className="hover:bg-canvas">
                <td className="py-2 px-4 text-text-secondary text-center">{rowIdx + 1}</td>
                {parsedData.columns.map((col, colIdx) => (
                  <td key={colIdx} className="py-2 px-4 truncate max-w-[200px]" title={String(row[colIdx] ?? '')}>
                    {String(row[colIdx] ?? '')}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap items-center justify-end gap-3">
        {participants && (
          <>
            <p className="text-sm text-text-secondary">Each row has its own entry in &ldquo;{participants}&rdquo;, so you can also describe the participants.</p>
            <Link href="/table-one" className={buttonClass('secondary', 'md')}>Make a Table 1</Link>
          </>
        )}
        <Link 
          href="/templates" 
          className={buttonClass('primary', 'md')}
        >
          Proceed to Templates
        </Link>
      </div>
    </div>
  );
}
