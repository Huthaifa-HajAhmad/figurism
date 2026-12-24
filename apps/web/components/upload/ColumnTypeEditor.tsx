'use client';

import React from 'react';
import { ChevronDown } from 'lucide-react';
import { ColumnType } from '@/lib/parser/types';
import { useDataStore } from '@/stores/data-store';

interface ColumnTypeEditorProps {
  columnIndex: number;
  columnName: string;
  currentType: ColumnType;
}

const typeColors: Record<ColumnType, string> = {
  numerical: 'bg-sky',
  categorical: 'bg-lilac',
  text: 'bg-surface',
  date: 'bg-coral',
  boolean: 'bg-butter',
  genomic_id: 'bg-accent-light',
  unknown: 'bg-surface',
};

const types: ColumnType[] = ['numerical', 'categorical', 'text', 'date', 'boolean', 'genomic_id'];

export function ColumnTypeEditor({ columnIndex, columnName, currentType }: ColumnTypeEditorProps) {
  const { updateColumnType } = useDataStore();

  return (
    <div className="relative inline-block mt-2">
      <select
        aria-label={`Type of the column ${columnName}`}
        value={currentType}
        onChange={(e) => updateColumnType(columnIndex, e.target.value as ColumnType)}
        className={`appearance-none min-h-6 rounded-xs border border-border-strong py-0.5 pl-2 pr-6 text-caption ${typeColors[currentType] || typeColors.text} cursor-pointer font-medium`}
      >
        {types.map(type => (
          <option key={type} value={type}>
            {type.replace('_', ' ')}
          </option>
        ))}
      </select>
      <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-1 text-text-secondary">
        <ChevronDown className="w-3 h-3" />
      </div>
    </div>
  );
}
