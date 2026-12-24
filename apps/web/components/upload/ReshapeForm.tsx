import React, { useId, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { INPUT_CLASS, LABEL_CLASS } from '@/components/ui/field';
import type { ParsedData } from '@/lib/parser/types';
import { countDroppedCells, findReshapeProblem, startReshape, stemsOf, toLongTable, type Reshape } from '@/lib/parser/wide-table';

/** The preview shows this many values. */
const PREVIEW_ROWS = 6;
const MOST_STEMS = 4;

interface ReshapeFormProps {
  data: ParsedData;
  onUse: (table: ParsedData) => void;
  onClose: () => void;
}

function NameField({ label, value, onChange }: { label: string; value: string; onChange: (name: string) => void }) {
  const id = useId();
  return (
    <div className="w-56">
      <label htmlFor={id} className={LABEL_CLASS}>{label}</label>
      <input id={id} value={value} onChange={(event) => onChange(event.target.value)} className={INPUT_CLASS} />
    </div>
  );
}

function ColumnChoice({ data, selected, onChange }: { data: ParsedData; selected: number[]; onChange: (selected: number[]) => void }) {
  const isNumber = (index: number) => data.columns[index].inferredType === 'numerical';
  const toggle = (index: number) =>
    onChange(selected.includes(index) ? selected.filter((other) => other !== index) : [...selected, index].sort((a, b) => a - b));
  return (
    <fieldset>
      <legend className={LABEL_CLASS}>Columns that hold the same measurement</legend>
      <div className="flex max-h-40 flex-wrap gap-x-4 gap-y-1 overflow-y-auto">
        {data.headers.map((header, index) => isNumber(index) && (
          <label key={index} className="flex items-center gap-1.5 text-xs">
            <input type="checkbox" checked={selected.includes(index)} onChange={() => toggle(index)} />
            {header}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function ResultPreview({ data, reshape }: { data: ParsedData; reshape: Reshape }) {
  const table = toLongTable({ ...data, rows: data.rows.slice(0, PREVIEW_ROWS) }, reshape);
  return (
    <div className="overflow-x-auto rounded-md border border-border">
      <table className="w-full text-left text-xs">
        <caption className="p-2 text-left text-text-secondary">The first rows of the new table</caption>
        <thead className="bg-surface">
          <tr>{table.headers.map((header) => <th key={header} scope="col" className="px-3 py-1.5 font-mono font-medium">{header}</th>)}</tr>
        </thead>
        <tbody className="divide-y divide-border font-mono">
          {table.rows.slice(0, PREVIEW_ROWS).map((row, index) => (
            <tr key={index}>{row.map((cell, column) => <td key={column} className="px-3 py-1.5">{String(cell ?? '')}</td>)}</tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** The user chooses the columns and sees the new table before it is used. */
export function ReshapeForm({ data, onUse, onClose }: ReshapeFormProps) {
  const [reshape, setReshape] = useState(() => startReshape(data));
  const change = (changes: Partial<Reshape>) => setReshape({ ...reshape, ...changes });
  const stems = stemsOf(reshape.selected.map((index) => data.headers[index]));
  // A choice of other columns can take the groups away.
  const used = { ...reshape, hasStems: reshape.hasStems && stems.length > 0 };
  const problem = findReshapeProblem(data, used);
  const emptyCells = countDroppedCells(data, used);

  return (
    <section aria-label="Change the shape of the table" className="space-y-4 rounded-lg border border-border bg-surface-elevated p-4">
      <p className="text-sm text-text-secondary">The values of the chosen columns go below each other, and the column names become a column. All other columns stay and repeat.</p>
      <ColumnChoice data={data} selected={reshape.selected} onChange={(selected) => change({ selected })} />
      <div className="flex flex-wrap gap-4">
        <NameField label="Name of the column with the old names" value={reshape.nameColumn} onChange={(nameColumn) => change({ nameColumn })} />
        <NameField label="Name of the column with the values" value={reshape.valueColumn} onChange={(valueColumn) => change({ valueColumn })} />
      </div>
      {stems.length > 0 && (
        <label className="flex items-center gap-1.5 text-xs">
          <input type="checkbox" checked={used.hasStems} onChange={(event) => change({ hasStems: event.target.checked })} />
          Add a column with the name without its number: {stems.slice(0, MOST_STEMS).join(', ')}{stems.length > MOST_STEMS && ' …'}
        </label>
      )}
      {problem ? <p role="alert" className="text-sm text-error">{problem}</p> : <ResultPreview data={data} reshape={used} />}
      {emptyCells > 0 && (
        <p role="status" className="text-xs text-text-secondary">{emptyCells === 1 ? '1 empty cell gets' : `${emptyCells} empty cells get`} no row.</p>
      )}
      <div className="flex gap-2">
        <Button variant="primary" disabled={problem !== ''} onClick={() => onUse(toLongTable(data, used))}>Use this table</Button>
        <Button onClick={onClose}>Cancel</Button>
      </div>
    </section>
  );
}
