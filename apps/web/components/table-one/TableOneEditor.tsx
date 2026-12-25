'use client';

import React, { useId, useState } from 'react';
import Link from 'next/link';
import { PiiScanner } from '@/components/pii/PiiScanner';
import { CustomSelect } from '@/components/ui/CustomSelect';
import { INPUT_CLASS, LABEL_CLASS } from '@/components/ui/field';
import type { ParsedData } from '@/lib/parser/types';
import { useDataStore } from '@/stores/data-store';
import { nameOfColumn, RowChoices } from './RowChoices';
import { TableExport } from './TableExport';
import { TablePreview } from './TablePreview';
import { TableWarnings } from './TableWarnings';
import { useTableOne, type TableOneState } from './useTableOne';

type GroupFieldProps = Pick<TableOneState, 'group' | 'groupOptions' | 'isGroupSuggested' | 'setGroup'>;

/** A column can have any name, also none. So the field works with the places of the columns. */
const NO_GROUPS = '-1';

function GroupField({ group, groupOptions, isGroupSuggested, setGroup }: GroupFieldProps) {
  const id = useId();
  const hint = isGroupSuggested
    ? `"${group}" is suggested, because its name stands for the groups of a study.`
    : group === null && groupOptions.length > 0 && 'Does your study compare groups? Then choose the column that names them.';
  return (
    <div>
      <label htmlFor={id} className={LABEL_CLASS}>Groups beside each other</label>
      <CustomSelect
        id={id} size="sm" value={group === null ? NO_GROUPS : String(groupOptions.indexOf(group))} onChange={(place) => setGroup(groupOptions[Number(place)] ?? null)}
        options={[{ value: NO_GROUPS, label: 'No groups, all participants together' }, ...groupOptions.map((name, i) => ({ value: String(i), label: nameOfColumn(name) }))]}
      />
      {hint && <p className="mt-1 text-xs text-text-secondary">{hint}</p>}
    </div>
  );
}

function LoadedTable({ data }: { data: ParsedData }) {
  const scan = useDataStore((state) => state.piiScanResult);
  const { rows, changeRow, table, small, repeats, ...groups } = useTableOne(data, scan);
  const [title, setTitle] = useState('Table 1. Characteristics of the participants');
  const titleId = useId();
  return (
    <div className="space-y-6">
      <TableWarnings repeats={repeats} small={small} />
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor={titleId} className={LABEL_CLASS}>Title</label>
          <input id={titleId} type="text" value={title} onChange={(e) => setTitle(e.target.value)} className={INPUT_CLASS} />
        </div>
        <GroupField {...groups} />
      </div>
      {table.rows.length > 0
        ? <TablePreview title={title} table={table} />
        : <p className="py-6 text-center text-sm text-text-secondary">Choose at least one column below.</p>}
      <TableExport title={title} table={table} />
      <section className="space-y-2">
        <h2 className="text-h2 font-semibold">Rows</h2>
        <RowChoices rows={rows} changeRow={changeRow} />
      </section>
    </div>
  );
}

/** Makes the table that describes the participants of a study, from the open dataset. */
export function TableOneEditor() {
  const data = useDataStore((state) => state.parsedData);
  if (!data) {
    return <p className="py-6 text-sm text-text-secondary"><Link href="/upload" className="text-accent underline">Upload a dataset</Link> with one row for each participant to make this table.</p>;
  }
  return (
    <>
      <PiiScanner />
      <LoadedTable data={data} />
    </>
  );
}
