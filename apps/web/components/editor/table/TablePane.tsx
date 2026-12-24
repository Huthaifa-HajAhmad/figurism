import React, { useMemo } from 'react';
import { CircleDot, Search, TriangleAlert, X } from 'lucide-react';
import { IconButton } from '@/components/ui/IconButton';
import type { FigureEditor } from '../useFigureEditor';
import { columnRoles, isEmptyCell } from './column-roles';
import { countRows, filterRows, type RowFilter, type RowMarks } from './table-rows';
import { TableRows, type TableRowsProps } from './TableRows';

const FILTER_NAMES: Record<RowFilter, string> = { all: 'All', coloured: 'Coloured', 'left-out': 'Left out' };

function RowTools({ filters, counts, filter, onFilter, search, onSearch }: {
  filters: RowFilter[];
  counts: Record<RowFilter, number>;
  filter: RowFilter;
  onFilter: (filter: RowFilter) => void;
  search: string;
  onSearch: (search: string) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2 px-[18px] pb-3">
      <label className="flex h-9 flex-[1_1_170px] items-center gap-2 rounded-md border border-border-strong bg-surface-elevated px-2.5 text-text-secondary focus-within:outline focus-within:outline-2 focus-within:outline-offset-1 focus-within:outline-accent">
        <Search className="h-4 w-4 flex-none" />
        <input
          type="search"
          aria-label="Find in this table"
          placeholder="Find in this table"
          value={search}
          onChange={(event) => onSearch(event.target.value)}
          className="w-full min-w-0 bg-transparent text-sm text-text-primary outline-none placeholder:text-text-secondary"
        />
      </label>
      <div role="group" aria-label="Which rows" className="flex flex-wrap gap-1.5">
        {filters.map((name) => (
          <button
            key={name}
            type="button"
            aria-pressed={filter === name}
            onClick={() => onFilter(name)}
            className="h-9 rounded-md bg-surface px-3 text-sm font-medium transition-colors hover:bg-accent-light aria-pressed:bg-accent aria-pressed:text-text-inverse"
          >
            {FILTER_NAMES[name]} <span className="tabular-nums">{counts[name]}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

/** Says what the marks are, or why the rows of this chart have none. */
function RowNote({ marks, leftOutCount }: { marks: RowMarks; leftOutCount: number }) {
  const Icon = leftOutCount && marks.size ? TriangleAlert : CircleDot;
  const text = !marks.size
    ? 'A mark in this chart can stand for many rows, so a row has no mark of its own.'
    : leftOutCount
      ? `${leftOutCount} ${leftOutCount === 1 ? 'row is' : 'rows are'} not in the figure, because a value is missing or cannot be drawn.`
      : 'Every row has a mark in the figure. Point at a row to find it.';
  return (
    <footer className="flex items-center gap-2 border-t border-border px-[18px] py-3 text-sm text-text-secondary">
      <Icon className="h-4 w-4 flex-none" />
      {text}
    </footer>
  );
}

interface TablePaneProps
  extends Pick<FigureEditor, 'data' | 'headers' | 'fileName' | 'template' | 'mappings'>,
    Pick<TableRowsProps, 'marks' | 'chosen' | 'pointed' | 'onChoose' | 'onPoint'> {
  /** The width in percent of the window. */
  share: number;
  filter: RowFilter;
  onFilter: (filter: RowFilter) => void;
  search: string;
  onSearch: (search: string) => void;
  onClose: () => void;
}

/** The table of the figure, beside the figure. A row and its mark point to each other. */
export function TablePane({ data, headers, fileName, template, mappings, share, filter, onFilter, search, onSearch, onClose, ...rows }: TablePaneProps) {
  const { marks, chosen } = rows;
  const roles = useMemo(() => columnRoles(template, mappings), [template, mappings]);
  const counts = useMemo(() => countRows(data, marks), [data, marks]);
  // Only some charts have grey marks for rows that are not remarkable.
  const filters: RowFilter[] = !marks.size ? ['all'] : counts.coloured < marks.size ? ['all', 'coloured', 'left-out'] : ['all', 'left-out'];
  const usedFilter = filters.includes(filter) ? filter : 'all';
  const shown = useMemo(() => filterRows(data, { marks, filter: usedFilter, search }), [data, marks, usedFilter, search]);

  return (
    <section
      id="figure-table"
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
      <RowTools filters={filters} counts={counts} filter={usedFilter} onFilter={onFilter} search={search} onSearch={onSearch} />
      {/* With a new key, another filter or search starts at the top of the list. */}
      <TableRows key={`${usedFilter} ${search}`} data={data} headers={headers} roles={roles} shown={shown} {...rows} />
      <RowNote marks={marks} leftOutCount={counts['left-out']} />
      <p role="status" className="sr-only">
        {chosen !== null && headers.map((header) => `${header}: ${isEmptyCell(data[chosen]?.[header]) ? 'missing' : data[chosen][header]}`).join(', ')}
      </p>
    </section>
  );
}
