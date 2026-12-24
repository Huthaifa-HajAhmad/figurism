import React from 'react';
import { X } from 'lucide-react';
import { IconButton } from '@/components/ui/IconButton';
import type { FigureEditor } from './useFigureEditor';

interface TablePaneProps extends Pick<FigureEditor, 'data' | 'headers' | 'fileName'> {
  /** In percent of the window. */
  share: number;
  onClose: () => void;
}

/** The table of the figure, beside the figure. */
export function TablePane({ data, headers, fileName, share, onClose }: TablePaneProps) {
  return (
    <section
      aria-label="Table of this figure"
      style={{ width: `${share}vw`, viewTransitionName: 'table' }}
      className="flex flex-none flex-col overflow-hidden bg-canvas max-tablet:h-[44vh] max-tablet:!w-full max-tablet:border-t max-tablet:border-border"
    >
      <header className="flex items-center gap-3 py-3 pl-[18px] pr-2.5">
        <p className="mr-auto flex min-w-0 flex-wrap items-baseline gap-x-2">
          <strong className="truncate font-semibold">{fileName}</strong>
          <span className="text-sm text-text-secondary">{data.length} rows, {headers.length} columns</span>
        </p>
        <IconButton label="Close the table" onClick={onClose}><X className="h-4 w-4" /></IconButton>
      </header>
      <div tabIndex={0} role="group" aria-label="Rows" className="min-h-0 flex-1 overflow-auto bg-surface-elevated">
        <table className="w-full border-collapse font-mono text-xs">
          <thead>
            <tr>
              {headers.map((header) => (
                <th key={header} className="sticky top-0 whitespace-nowrap bg-surface px-3.5 py-2 text-left font-medium">{header}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.slice(0, 100).map((row, index) => (
              <tr key={index}>
                {headers.map((header) => (
                  <td key={header} className="max-w-[200px] truncate border-b border-surface px-3.5 py-[7px]">{String(row[header] ?? '')}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
