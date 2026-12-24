'use client';

import React, { useState } from 'react';
import { Button } from '@/components/ui/Button';
import type { ParsedData } from '@/lib/parser/types';
import { findWideColumns } from '@/lib/parser/wide-table';
import { useDataStore } from '@/stores/data-store';
import { ReshapeForm } from './ReshapeForm';

/** Offers to turn a table with one column for each group into a table with one row for each value. */
export function TableShape() {
  const { parsedData, replaceTable } = useDataStore();
  const [openTable, setOpenTable] = useState<ParsedData | null>(null);
  if (!parsedData) return null;

  const { original } = parsedData;
  if (original) {
    return (
      <div className="flex flex-wrap items-center gap-3 text-sm text-text-secondary">
        <p role="status">The table now has one row for each value.</p>
        <Button onClick={() => replaceTable(original)}>Back to the original table</Button>
      </div>
    );
  }
  if (openTable === parsedData) {
    return <ReshapeForm data={parsedData} onUse={replaceTable} onClose={() => setOpenTable(null)} />;
  }

  const numbers = parsedData.columns.filter(({ inferredType }) => inferredType === 'numerical').length;
  if (numbers < 2 || parsedData.canvasData) return null;
  const isWide = findWideColumns(parsedData).length > 0;
  return (
    <div className="flex flex-wrap items-center gap-3 text-sm text-text-secondary">
      {isWide && <p>If this table has one column for each group or sample, change its shape. Most charts need one row for each value.</p>}
      <Button onClick={() => setOpenTable(parsedData)}>Change the shape of the table</Button>
    </div>
  );
}
