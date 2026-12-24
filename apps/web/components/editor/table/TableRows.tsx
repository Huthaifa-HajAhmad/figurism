import React, { useLayoutEffect, useRef, useState } from 'react';
import type { Row } from '@/lib/charts/values';
import { isEmptyCell, type ColumnRole } from './column-roles';
import { findWindow, ROW_HEIGHT, type RowMarks } from './table-rows';

const ROLE_COLOURS: Record<ColumnRole['kind'], string> = { x: 'bg-sky', y: 'bg-coral', name: 'bg-butter', other: 'bg-lilac' };

export interface TableRowsProps {
  data: Row[];
  headers: string[];
  roles: Map<string, ColumnRole>;
  marks: RowMarks;
  /** The numbers of the rows to show. */
  shown: number[];
  chosen: number | null;
  pointed: number | null;
  onChoose: (row: number | null) => void;
  onPoint: (row: number | null) => void;
}

/** The colour of the mark, or an empty ring for a row that the figure leaves out. A person of a family tree has no single colour. */
function MarkDot({ mark }: { mark?: Element }) {
  const colour = mark && (mark.getAttribute('fill') ?? 'var(--color-text-secondary)');
  return (
    <span
      title={mark ? undefined : 'Not in the figure'}
      style={{ background: colour }}
      className={`mr-2 inline-block h-[9px] w-[9px] rounded-full ${mark ? '' : 'border-[1.5px] border-warning'}`}
    />
  );
}

function Head({ headers, roles }: Pick<TableRowsProps, 'headers' | 'roles'>) {
  return (
    <thead>
      <tr>
        {headers.map((header) => {
          const role = roles.get(header);
          return (
            <th key={header} scope="col" className={`sticky top-0 z-[1] whitespace-nowrap px-3.5 pb-2 pt-[9px] text-left align-top font-medium ${role ? ROLE_COLOURS[role.kind] : 'bg-surface'}`}>
              <span className="font-mono">{header}</span>
              <small className="block text-xs text-text-secondary">{role?.label ?? 'Not used'}</small>
            </th>
          );
        })}
      </tr>
    </thead>
  );
}

interface TableRowProps extends Pick<TableRowsProps, 'headers' | 'roles' | 'marks' | 'onChoose' | 'onPoint'> {
  row: Row;
  /** The number of the row in the data. */
  number: number;
  /** The number of the line in the shown table, for screen readers. The line with the column names is 1. */
  place: number;
  isChosen: boolean;
  isPointed: boolean;
}

function TableRow({ row, number, place, isChosen, isPointed, headers, roles, marks, onChoose, onPoint }: TableRowProps) {
  return (
    <tr
      data-row={number}
      aria-rowindex={place}
      aria-current={isChosen || undefined}
      onMouseEnter={() => onPoint(number)}
      onClick={() => onChoose(isChosen ? null : number)}
      style={{ height: ROW_HEIGHT }}
      className={`cursor-pointer aria-[current=true]:bg-accent-light ${isPointed ? 'bg-accent-subtle' : ''}`}
    >
      {headers.map((header, column) => {
        const isMissing = roles.get(header)?.isRequired && isEmptyCell(row[header]);
        return (
          <td key={header} className={`max-w-[200px] truncate border-b border-surface px-3.5 ${isMissing ? 'bg-warning-light text-warning' : ''}`}>
            {column === 0 && marks.size > 0 && <MarkDot mark={marks.get(row)} />}
            {isMissing ? 'missing' : String(row[header] ?? '')}
          </td>
        );
      })}
    </tr>
  );
}

/** Finds the rows that are visible, and scrolls to a row that was just chosen. */
function useVisibleRows(shown: number[], chosen: number | null) {
  const ref = useRef<HTMLDivElement>(null);
  const [view, setView] = useState({ scrollTop: 0, height: 800 });
  const { first, last } = findWindow(view, shown.length);
  const readView = () => setView({ scrollTop: ref.current!.scrollTop, height: ref.current!.clientHeight || 800 });

  // A row that was chosen in the figure can be far away.
  useLayoutEffect(() => {
    const box = ref.current!;
    const top = shown.indexOf(chosen ?? -1) * ROW_HEIGHT;
    const isVisible = top >= box.scrollTop && top + 2 * ROW_HEIGHT <= box.scrollTop + box.clientHeight;
    if (chosen !== null && top >= 0 && !isVisible) box.scrollTop = top - box.clientHeight / 2;
    // The filter can move the row away on purpose, so only a new choice scrolls.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chosen]);

  return { ref, first, last, readView };
}

/** The rows of the table. Only the visible ones are in the page, because a table can have many thousands. */
export function TableRows({ data, headers, roles, marks, shown, chosen, pointed, onChoose, onPoint }: TableRowsProps) {
  const { ref, first, last, readView } = useVisibleRows(shown, chosen);
  const moveChoice = (event: React.KeyboardEvent) => {
    const steps: Record<string, number> = { ArrowDown: 1, ArrowUp: -1 };
    if (!steps[event.key] || shown.length === 0) return;
    event.preventDefault();
    const position = chosen === null ? -1 : shown.indexOf(chosen);
    onChoose(shown[Math.min(Math.max(position + steps[event.key], 0), shown.length - 1)]);
  };

  return (
    <div
      ref={ref}
      data-scroll
      tabIndex={0}
      role="group"
      aria-label="Rows. The arrow keys move the choice."
      onScroll={readView}
      onKeyDown={moveChoice}
      onMouseLeave={() => onPoint(null)}
      className="min-h-0 flex-1 overflow-auto bg-surface-elevated"
    >
      <table aria-rowcount={shown.length + 1} className="w-full border-collapse text-xs">
        <Head headers={headers} roles={roles} />
        <tbody className="font-mono">
          {first > 0 && <tr aria-hidden="true" style={{ height: first * ROW_HEIGHT }} />}
          {shown.slice(first, last).map((index, position) => (
            <TableRow
              key={index}
              row={data[index]}
              number={index}
              place={first + position + 2}
              isChosen={index === chosen}
              isPointed={index === pointed}
              {...{ headers, roles, marks, onChoose, onPoint }}
            />
          ))}
          {last < shown.length && <tr aria-hidden="true" style={{ height: (shown.length - last) * ROW_HEIGHT }} />}
        </tbody>
      </table>
      {shown.length === 0 && <p className="px-[18px] py-5 text-sm text-text-secondary">No row fits.</p>}
    </div>
  );
}
