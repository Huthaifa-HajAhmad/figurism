'use client';

import React from 'react';
import { useDataStore } from '@/stores/data-store';

/** Lets the user choose a sheet of an Excel file. Every sheet that is opened is checked for personal data. */
export function SheetPicker() {
  const { sheets, parsedData, loadData } = useDataStore();
  if (sheets.length < 2) return null;

  return (
    <label className="flex items-center space-x-2 text-sm text-gray-700">
      <span>Sheet</span>
      <select
        value={sheets.findIndex((sheet) => sheet.sheetName === parsedData?.sheetName)}
        onChange={(event) => loadData(sheets[Number(event.target.value)], sheets)}
        className="border border-gray-300 rounded px-2 py-1 bg-white"
      >
        {sheets.map((sheet, index) => (
          <option key={sheet.sheetName} value={index}>{sheet.sheetName}</option>
        ))}
      </select>
    </label>
  );
}
