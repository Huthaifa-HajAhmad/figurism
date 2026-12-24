import { useEffect, useMemo, useState } from 'react';
import type { Row } from '@/lib/charts/values';
import type { Workspace } from '@/components/workspace/useWorkspace';
import type { RowFilter } from './table-rows';
import { useRowMarks } from './useRowMarks';

/** Connects the table and the figure: which row is chosen, which one is under the mouse, and which mark belongs to it. */
export function useRowLink(data: Row[], { view, toggle, showRow, chooseRow }: Workspace, canvasRef: React.RefObject<HTMLElement | null>) {
  const marks = useRowMarks(canvasRef, view.isTableOpen);
  const [filter, setFilter] = useState<RowFilter>('all');
  const [pointed, setPointed] = useState<number | null>(null);
  // Another table has other rows, so the old choice means nothing there.
  useEffect(() => {
    chooseRow(null);
    setPointed(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);

  const numberOf = useMemo(() => new Map(data.map((row, index) => [row, index])), [data]);
  const shown = pointed ?? view.row;
  const mark = shown === null ? undefined : marks.get(data[shown]);

  return {
    table: { marks, filter, onFilter: setFilter, chosen: view.row, pointed, onChoose: chooseRow, onPoint: setPointed },
    figure: {
      onPointRow: (row: Row | null) => setPointed(row && (numberOf.get(row) ?? null)),
      onPressRow: view.isTableOpen ? (row: Row) => showRow(numberOf.get(row)!) : undefined,
    },
    showLeftOut: () => {
      setFilter('left-out');
      if (!view.isTableOpen) toggle('table');
    },
    /** The row and the mark that the line connects now. */
    thread: view.isTableOpen && shown !== null && mark ? { row: shown, mark } : null,
  };
}
