'use client';

import React from 'react';
import { CustomSelect } from '@/components/ui/CustomSelect';
import { useDataStore } from '@/stores/data-store';

/** Lets the user choose a sheet of an Excel file. Every sheet that is opened is checked for personal data. */
export function SheetPicker() {
  const { sheets, parsedData, loadData } = useDataStore();
  if (sheets.length < 2) return null;

  return (
    <label className="flex items-center gap-2 text-sm font-medium">
      <span>Sheet</span>
      <CustomSelect
        size="sm"
        className="max-w-48"
        value={String(sheets.findIndex((sheet) => sheet.sheetName === parsedData?.sheetName))}
        onChange={(index) => loadData(sheets[Number(index)], sheets)}
        options={sheets.map((sheet, index) => ({ value: String(index), label: sheet.sheetName ?? '' }))}
      />
    </label>
  );
}
