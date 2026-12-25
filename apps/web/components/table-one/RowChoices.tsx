import React from 'react';
import { CustomSelect } from '@/components/ui/CustomSelect';
import { INPUT_CLASS } from '@/components/ui/field';
import type { Display } from '@/lib/table-one/types';
import type { TableOneState } from './useTableOne';

const DISPLAY_NAMES: Record<Display, string> = {
  'mean-sd': 'Mean (SD)', 'median-iqr': 'Median (quartiles)', 'median-range': 'Median (range)', entries: 'Count of each entry', yes: 'Count of "yes" only',
};

/** Programs such as R write tables whose first column has no name. */
export const nameOfColumn = (column: string) => column.trim() || '(no name)';

type RowProps = Pick<TableOneState, 'changeRow'> & { row: TableOneState['rows'][number] };

function ChoiceRow({ row: { column, label, typedLabel, display, displays, isIncluded, reason }, changeRow }: RowProps) {
  const isPossible = display !== null;
  return (
    <tr className="border-t border-border">
      <td className="py-2 pl-4 pr-2">
        <input type="checkbox" aria-label={`Use "${nameOfColumn(column)}"`} checked={isPossible && isIncluded} disabled={!isPossible} onChange={(e) => changeRow(column, { isIncluded: e.target.checked })} className="h-4 w-4 cursor-pointer align-middle" />
      </td>
      <th scope="row" className="px-2 py-2 text-left font-mono text-xs font-normal">{nameOfColumn(column)}</th>
      <td className="min-w-40 px-2 py-2">
        <input type="text" aria-label={`Name of "${nameOfColumn(column)}"`} value={typedLabel ?? label} disabled={!isPossible} onChange={(e) => changeRow(column, { label: e.target.value })} className={INPUT_CLASS} />
      </td>
      <td className="min-w-44 px-2 py-2">
        {isPossible && (
          <CustomSelect label={`Show "${nameOfColumn(column)}" as`} size="sm" value={display} onChange={(value) => changeRow(column, { display: value as Display })} options={displays.map((value) => ({ value, label: DISPLAY_NAMES[value] }))} />
        )}
      </td>
      <td className="min-w-56 px-2 py-2 pr-4 text-xs text-text-secondary">{reason}</td>
    </tr>
  );
}

/** For each column of the data: whether it stands in the table, its name there and how it is counted. */
export function RowChoices({ rows, changeRow }: Pick<TableOneState, 'rows' | 'changeRow'>) {
  return (
    <div className="overflow-x-auto rounded-lg border border-border bg-surface-elevated">
      <table aria-label="Rows of the table" className="w-full text-left text-xs">
        <thead className="bg-surface text-text-secondary">
          <tr>
            <th scope="col" className="py-2 pl-4 pr-2 font-medium">Use</th>
            {['Column', 'Name in the table', 'Show as', 'Why this is suggested'].map((name) => <th key={name} scope="col" className="px-2 py-2 font-medium">{name}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => <ChoiceRow key={row.column} row={row} changeRow={changeRow} />)}
        </tbody>
      </table>
    </div>
  );
}
