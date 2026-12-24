import React, { useState } from 'react';
import { ChevronDown, ChevronUp, Table2 } from 'lucide-react';
import type { FigureEditor } from './useFigureEditor';

type DataDrawerProps = Pick<FigureEditor, 'data' | 'headers'>;

function DataTable({ data, headers }: DataDrawerProps) {
  return (
    <div className="flex-1 overflow-auto">
      <table className="w-full text-xs text-left border-collapse">
        <thead className="text-caption font-mono bg-surface sticky top-0">
          <tr>
            {headers.map((header) => (
              <th key={header} className="px-4 py-2 font-medium">{header}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {data.slice(0, 100).map((row, index) => (
            <tr key={index} className="hover:bg-canvas transition-colors">
              {headers.map((header) => (
                <td key={header} className="px-4 py-1.5 font-mono truncate max-w-[200px]">
                  {String(row[header] ?? '')}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function DataDrawer({ data, headers }: DataDrawerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const Chevron = isOpen ? ChevronDown : ChevronUp;
  return (
    <div
      className={`bg-surface-elevated border-t border-border flex flex-col transition-all duration-200 ${
        isOpen ? 'h-64' : 'h-10'
      }`}
    >
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="px-4 h-10 flex-shrink-0 flex justify-between items-center bg-canvas hover:bg-surface transition-colors w-full text-left"
      >
        <div className="flex items-center gap-2">
          <Table2 className="w-4 h-4 text-text-secondary" />
          <span className="text-xs font-semibold">Data Source Preview</span>
          <span className="text-xs text-text-secondary">
            {data.length} records • {headers.length} columns
          </span>
        </div>
        <div className="flex items-center gap-1 text-xs text-text-secondary">
          <span>{isOpen ? 'Hide Data' : 'Show Data'}</span>
          <Chevron className="w-4 h-4" />
        </div>
      </button>
      {isOpen && <DataTable data={data} headers={headers} />}
    </div>
  );
}
