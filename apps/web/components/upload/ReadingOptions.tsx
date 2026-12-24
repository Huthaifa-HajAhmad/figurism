'use client';

import React, { useRef } from 'react';
import { readSource } from '@/lib/parser/csv-parser';
import type { ReadingChoice } from '@/lib/parser/types';
import { useDataStore } from '@/stores/data-store';

const DECIMAL_SIGNS = [
  { value: '.', label: 'point' },
  { value: ',', label: 'comma' },
];
const ENCODINGS = [
  { value: 'utf-8', label: 'UTF-8' },
  { value: 'windows-1252', label: 'Windows, Western Europe' },
  { value: 'windows-1250', label: 'Windows, Central Europe' },
  { value: 'macintosh', label: 'Older Mac' },
  { value: 'utf-16le', label: 'UTF-16' },
  { value: 'utf-16be', label: 'UTF-16, big-endian' },
];

interface ChoiceProps {
  label: string;
  options: { value: string; label: string }[];
  /** What the app found or the user chose. */
  used: string;
  chosen?: string;
  onChoose: (value: string | undefined) => void;
}

function Choice({ label, options, used, chosen, onChoose }: ChoiceProps) {
  const usedLabel = options.find(({ value }) => value === used)?.label ?? used;
  return (
    <label className="flex items-center space-x-2 text-sm text-text-secondary">
      <span>{label}</span>
      <select value={chosen ?? ''} onChange={(event) => onChoose(event.target.value || undefined)} className="rounded-md border border-border-strong bg-surface-elevated px-2 py-1 text-text-primary">
        <option value="">{chosen ? 'Automatic' : `Automatic (${usedLabel})`}</option>
        {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select>
    </label>
  );
}

/** Shows how the text of a table was read, and reads it again when the user chooses something else. */
export function ReadingOptions() {
  const { parsedData, loadData, setError } = useDataStore();
  const lastRequest = useRef(0);
  const reading = parsedData?.reading;
  if (!reading) return null;

  const readAgain = async (change: ReadingChoice) => {
    const request = ++lastRequest.current;
    const table = await readSource(reading.source, { ...reading.chosen, ...change });
    // Meanwhile the user can choose something else, open another file, or remove personal data that this table still has.
    const isStillOpen = useDataStore.getState().parsedData?.reading?.source === reading.source;
    if (request !== lastRequest.current || !isStillOpen) return;
    if (table.rows.length === 0) setError('Read in this way, the file has no rows. The table below did not change.');
    else loadData({ ...table, fileName: parsedData.fileName });
  };
  // The browser cannot read a file again after it was moved or changed.
  const choose = (change: ReadingChoice) => readAgain(change).catch(() => setError('The file could not be read again. Please upload it again.'));

  return (
    <div className="flex flex-wrap items-center gap-4">
      <Choice label="Decimal sign" options={DECIMAL_SIGNS} used={reading.decimal} chosen={reading.chosen.decimal} onChoose={(decimal) => choose({ decimal: decimal as ReadingChoice['decimal'] })} />
      {reading.encoding && (
        <Choice label="Text encoding" options={ENCODINGS} used={reading.encoding} chosen={reading.chosen.encoding} onChoose={(encoding) => choose({ encoding })} />
      )}
      {reading.hints.length > 0 && (
        <ul role="status" className="w-full p-3 text-sm bg-warning-light border border-warning-border text-warning rounded-md">
          {reading.hints.map((hint) => <li key={hint}>{hint}</li>)}
        </ul>
      )}
    </div>
  );
}
