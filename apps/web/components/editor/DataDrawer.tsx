import React, { useState } from 'react';
import { ChevronDown, ChevronUp, Table2 } from 'lucide-react';
import type { FigureEditor } from './useFigureEditor';

type DataDrawerProps = Pick<FigureEditor, 'data' | 'headers'>;

function DataTable({ data, headers }: DataDrawerProps) {
  return (
    <div className="flex-1 overflow-auto p-3 bg-white">
      <table className="w-full text-xs text-left border-collapse">
        <thead className="text-[11px] font-mono text-gray-600 uppercase bg-gray-50/80 sticky top-0 border-b border-gray-200">
          <tr>
            {headers.map((header) => (
              <th key={header} className="px-3 py-2 font-semibold tracking-wider">{header}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {data.slice(0, 100).map((row, index) => (
            <tr key={index} className="hover:bg-gray-50/80 transition-colors">
              {headers.map((header) => (
                <td key={header} className="px-3 py-1.5 font-mono text-gray-700 truncate max-w-[200px]">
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
      className={`bg-white border-t border-gray-200 flex flex-col transition-all duration-200 z-10 shadow-lg ${
        isOpen ? 'h-64' : 'h-10'
      }`}
    >
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="px-4 h-10 border-b border-gray-100 flex justify-between items-center bg-gray-50 hover:bg-gray-100/80 transition-colors w-full text-left cursor-pointer select-none"
      >
        <div className="flex items-center gap-2">
          <Table2 className="w-4 h-4 text-[#0D7377]" />
          <span className="text-xs font-semibold text-gray-700">Data Source Preview</span>
          <span className="text-[11px] font-mono text-gray-600 bg-gray-200/80 px-2 py-0.5 rounded-full">
            {data.length} records • {headers.length} columns
          </span>
        </div>
        <div className="flex items-center gap-1 text-xs text-gray-600">
          <span>{isOpen ? 'Hide Data' : 'Show Data'}</span>
          <Chevron className="w-4 h-4 text-gray-600" />
        </div>
      </button>
      {isOpen && <DataTable data={data} headers={headers} />}
    </div>
  );
}
