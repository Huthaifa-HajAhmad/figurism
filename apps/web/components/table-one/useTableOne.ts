import { useMemo, useState } from 'react';
import type { ParsedData } from '@/lib/parser/types';
import type { PiiScanResult } from '@/lib/pii/types';
import { entryOf } from '@/lib/charts/name-order';
import { findSmallCounts } from '@/lib/table-one/small-counts';
import { findRepeats, suggestGroup, suggestRows } from '@/lib/table-one/suggest';
import { prepareTableOne } from '@/lib/table-one/summarize';
import type { RowChoice } from '@/lib/table-one/types';
import { readTableFacts } from '@/lib/templates/table-facts';

export type RowChange = Partial<Pick<RowChoice, 'label' | 'display' | 'isIncluded'>>;

/** The suggestion for Table 1 together with the changes of the user. The changes are kept apart, so that a new suggestion never replaces them. */
export function useTableOne(data: ParsedData, scan: PiiScanResult | null) {
  const facts = useMemo(() => readTableFacts(data), [data]);
  const personalColumns = useMemo(() => scan?.matches.map(({ columnName }) => columnName) ?? [], [scan]);
  const suggestedGroup = useMemo(() => suggestGroup(facts, personalColumns), [facts, personalColumns]);
  const repeats = useMemo(() => findRepeats(facts), [facts]);

  /** undefined: the user did not choose. null: the user wants no groups. */
  const [chosenGroup, setGroup] = useState<string | null>();
  const [changes, setChanges] = useState<Record<string, RowChange>>({});

  const isKnown = chosenGroup === null || (chosenGroup !== undefined && suggestedGroup.options.includes(chosenGroup));
  const group = isKnown ? chosenGroup : suggestedGroup.column;
  const suggested = useMemo(() => suggestRows(facts, group, personalColumns), [facts, group, personalColumns]);
  const rows = useMemo(() => suggested.map((row) => {
    const change = entryOf(changes, row.column) ?? {};
    // After a change of the data, a column can have other values that do not fit the choice any more.
    const display = change.display && row.displays.includes(change.display) ? change.display : row.display;
    return { ...row, ...change, display, label: change.label?.trim() ? change.label : row.label, typedLabel: change.label };
  }), [suggested, changes]);
  const buildTable = useMemo(() => prepareTableOne(facts, group), [facts, group]);
  const table = useMemo(() => {
    const { notes, ...parts } = buildTable(rows);
    // The note also stands in the exported file, where nobody sees the messages of this page.
    return { ...parts, notes: data.isCut ? [...notes, `The file was too large, so only its first ${data.rows.length} rows are counted.`] : notes };
  }, [buildTable, rows, data]);
  const small = useMemo(() => findSmallCounts(table), [table]);

  return {
    group, groupOptions: suggestedGroup.options, isGroupSuggested: !isKnown && group !== null, setGroup, repeats, rows, table, small,
    changeRow: (column: string, change: RowChange) => setChanges((all) => ({ ...all, [column]: { ...all[column], ...change } })),
  };
}

export type TableOneState = ReturnType<typeof useTableOne>;
