import React from 'react';
import type { TableOne } from '@/lib/table-one/types';

const LINE = 'border-text-primary';

/** The finished table, as it stands in the Word file. */
export function TablePreview({ title, table: { columns, rows, notes } }: { title: string; table: TableOne }) {
  return (
    <div className="overflow-x-auto rounded-lg border border-border bg-surface-elevated p-6">
      <table className={`w-full border-y ${LINE} text-sm`}>
        <caption className="pb-2 text-left font-semibold">{title}</caption>
        <thead>
          <tr className={`border-b ${LINE} align-bottom`}>
            <th scope="col" className="px-2 py-1.5 text-left font-semibold">Characteristic</th>
            {columns.map(({ name, count }, i) => (
              <th key={i} scope="col" className="px-2 py-1.5 text-center font-semibold">{name}<span className="block font-normal">(N = {count})</span></th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(({ label, isDetail, cells }, place) => (
            <tr key={place}>
              <th scope="row" className={`py-1 pr-2 text-left font-normal ${isDetail ? 'pl-8' : 'pl-2'}`}>{label}</th>
              {columns.map((_, i) => <td key={i} className="whitespace-nowrap px-2 py-1 text-center tabular-nums">{cells[i]?.text}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
      {notes.map((note) => <p key={note} className="mt-1.5 text-xs text-text-secondary">{note}</p>)}
    </div>
  );
}
