import { useEffect, useMemo, useState } from 'react';
import type { Row } from '@/lib/charts/values';
import type { Workspace } from '@/components/workspace/useWorkspace';
import type { FigureEditor } from '../useFigureEditor';
import { filterRows, type RowFilter } from './table-rows';
import { useRowMarks } from './useRowMarks';

/** Connects the table and the figure: which row is chosen, which one is under the mouse, and which mark belongs to it. */
export function useRowLink(
  editor: Pick<FigureEditor, 'figure' | 'data'>,
  { view, toggle, showRow, chooseRow }: Workspace,
  canvasRef: React.RefObject<HTMLElement | null>
) {
  const { data } = editor;
  const marks = useRowMarks(editor, canvasRef, view.isTableOpen);
  const [filter, setFilter] = useState<RowFilter>('all');
  const [search, setSearch] = useState('');
  const [pointed, setPointed] = useState<number | null>(null);
  // Another table has other rows, so the old choice means nothing there.
  useEffect(() => {
    chooseRow(null);
    setPointed(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);

  // A row that was chosen in the figure or with "Go to" must be visible. A later filter can still hide it.
  const chosenRow = view.row === null ? undefined : data[view.row];
  const makeVisible = (row: Row) => {
    if (filterRows([row], { marks, filter, search }).length > 0) return;
    setFilter('all');
    setSearch('');
  };
  useEffect(() => {
    if (chosenRow) makeVisible(chosenRow);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chosenRow]);

  const numberOf = useMemo(() => new Map(data.map((row, index) => [row, index])), [data]);
  const shown = pointed ?? view.row;
  const mark = shown === null ? undefined : marks.get(data[shown]);

  return {
    table: { marks, filter, onFilter: setFilter, search, onSearch: setSearch, chosen: view.row, pointed, onChoose: chooseRow, onPoint: setPointed },
    figure: {
      onPointRow: (row: Row | null) => setPointed(row && (numberOf.get(row) ?? null)),
      onPressRow: view.isTableOpen ? (row: Row) => { makeVisible(row); showRow(numberOf.get(row)!); } : undefined,
    },
    showLeftOut: () => {
      setFilter('left-out');
      if (!view.isTableOpen) toggle('table');
    },
    /** The row and the mark that the line connects now. */
    thread: view.isTableOpen && shown !== null && mark ? { row: shown, mark } : null,
  };
}
