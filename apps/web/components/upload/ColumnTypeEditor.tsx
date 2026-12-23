'use client';

import React from 'react';
import { ColumnType } from '@/lib/parser/types';
import { useDataStore } from '@/stores/data-store';

interface ColumnTypeEditorProps {
  columnIndex: number;
  columnName: string;
  currentType: ColumnType;
}

const typeColors: Record<ColumnType, string> = {
  numerical: 'bg-blue-100 text-blue-800 border-blue-200',
  categorical: 'bg-purple-100 text-purple-800 border-purple-200',
  text: 'bg-gray-100 text-gray-800 border-gray-200',
  date: 'bg-green-100 text-green-800 border-green-200',
  boolean: 'bg-yellow-100 text-yellow-800 border-yellow-200',
  genomic_id: 'bg-[#0D7377]/10 text-[#0D7377] border-[#0D7377]/20',
  unknown: 'bg-gray-100 text-gray-600 border-gray-200',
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
        className={`appearance-none text-xs pl-2 pr-6 py-1 rounded border ${typeColors[currentType] || typeColors.text} focus:ring-1 focus:ring-black cursor-pointer font-medium`}
      >
        {types.map(type => (
          <option key={type} value={type}>
            {type.toUpperCase()}
          </option>
        ))}
      </select>
      <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-1 text-current opacity-70">
        <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </div>
    </div>
  );
}
