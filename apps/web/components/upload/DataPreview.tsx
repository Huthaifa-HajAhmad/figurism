'use client';

import React from 'react';
import { useDataStore } from '@/stores/data-store';
import { ColumnTypeEditor } from './ColumnTypeEditor';
import { ReadingOptions } from './ReadingOptions';
import { SheetPicker } from './SheetPicker';
import Link from 'next/link';

export function DataPreview() {
  const { parsedData, isPiiStripped } = useDataStore();

  if (!parsedData) return null;

  const displayRows = parsedData.rows.slice(0, 50);

  return (
    <div className="mt-8 flex flex-col space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <h2 className="text-xl font-semibold text-gray-900 font-serif">Data Preview</h2>
          <SheetPicker />
          <div className="flex space-x-2 text-sm text-gray-600">
            <span className="bg-gray-100 px-2 py-1 rounded">{parsedData.rows.length} rows</span>
            <span className="bg-gray-100 px-2 py-1 rounded">{parsedData.columns.length} columns</span>
            {isPiiStripped && (
              <span className="bg-green-100 text-green-800 px-2 py-1 rounded flex items-center">
                <svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
                PII Stripped
              </span>
            )}
          </div>
        </div>
      </div>

      <ReadingOptions />

      {parsedData.parseErrors.length > 0 && (
        <div role="status" className="p-3 text-sm bg-yellow-50 border border-yellow-300 text-yellow-900 rounded-lg">
          <p className="font-medium">Please check your file:</p>
          <ul className="list-disc ml-5">
            {parsedData.parseErrors.slice(0, 5).map((error, index) => (
              <li key={index}>{error.row >= 0 ? `Row ${error.row + 1}: ` : ''}{error.message}</li>
            ))}
          </ul>
          {parsedData.parseErrors.length > 5 && <p>…and {parsedData.parseErrors.length - 5} more messages.</p>}
        </div>
      )}

      <div className="border rounded-lg overflow-x-auto shadow-sm bg-white">
        <table className="w-full text-left border-collapse text-sm font-mono">
          <thead className="bg-gray-50 border-b">
            <tr>
              <th className="py-3 px-4 text-xs font-semibold text-gray-600 w-12 text-center border-r">#</th>
              {parsedData.columns.map((col, idx) => (
                <th key={idx} className="py-3 px-4 border-r last:border-r-0 min-w-[150px]">
                  <div className="font-semibold text-gray-900">{col.name}</div>
                  <ColumnTypeEditor columnIndex={idx} columnName={col.name} currentType={col.inferredType} />
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y">
            {displayRows.map((row, rowIdx) => (
              <tr key={rowIdx} className="hover:bg-gray-50">
                <td className="py-2 px-4 text-gray-500 text-xs text-center border-r">{rowIdx + 1}</td>
                {parsedData.columns.map((col, colIdx) => (
                  <td key={colIdx} className="py-2 px-4 border-r last:border-r-0 text-gray-700 truncate max-w-[200px]" title={String(row[colIdx] ?? '')}>
                    {String(row[colIdx] ?? '')}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex justify-end pt-4 border-t">
        <Link 
          href="/templates" 
          className="px-6 py-2 bg-[#0D7377] text-white rounded-lg hover:bg-[#0b5a5d] transition-colors font-medium"
        >
          Proceed to Templates
        </Link>
      </div>
    </div>
  );
}
