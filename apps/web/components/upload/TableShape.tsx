'use client';

import React, { useState } from 'react';
import { Button } from '@/components/ui/Button';
import type { ParsedData } from '@/lib/parser/types';
import { findWideColumns } from '@/lib/parser/wide-table';
import { useDataStore } from '@/stores/data-store';
import { ReshapeForm } from './ReshapeForm';

/** Offers to turn a table with one column for each group into a table with one row for each value. */
export function TableShape() {
  const { parsedData, sheets, loadData } = useDataStore();
  const [openTable, setOpenTable] = useState<ParsedData | null>(null);
  if (!parsedData) return null;

  const { original } = parsedData;
  if (original) {
    return (
      <div className="flex flex-wrap items-center gap-3 text-sm text-text-secondary">
        <p role="status">The table now has one row for each value.</p>
        <Button onClick={() => loadData(original, sheets)}>Back to the original table</Button>
      </div>
    );
  }
  if (openTable === parsedData) {
    return <ReshapeForm data={parsedData} onUse={(table) => loadData(table, sheets)} onClose={() => setOpenTable(null)} />;
  }

  const numbers = parsedData.columns.filter(({ inferredType }) => inferredType === 'numerical').length;
  if (numbers < 2 || parsedData.canvasData) return null;
  const isWide = findWideColumns(parsedData).length > 0;
  return (
    <div className="flex flex-wrap items-center gap-3 text-sm text-text-secondary">
      {isWide && <p>This table seems to have one column for each group or sample. Most charts need one row for each value.</p>}
      <Button onClick={() => setOpenTable(parsedData)}>Change the shape of the table</Button>
    </div>
  );
}
