'use client';

import React from 'react';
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
    <label className="flex items-center space-x-2 text-sm text-gray-700">
      <span>{label}</span>
      <select value={chosen ?? ''} onChange={(event) => onChoose(event.target.value || undefined)} className="border border-gray-300 rounded px-2 py-1 bg-white">
        <option value="">{chosen ? 'Automatic' : `Automatic (${usedLabel})`}</option>
        {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select>
    </label>
  );
}

/** Shows how the text of a table was read, and reads it again when the user chooses something else. */
export function ReadingOptions() {
  const { parsedData, loadData, setError } = useDataStore();
  const reading = parsedData?.reading;
  if (!reading) return null;

  const readAgain = (change: ReadingChoice) =>
    readSource(reading.source, { ...reading.chosen, ...change }).then(
      (table) => loadData({ ...table, fileName: parsedData.fileName }),
      (error: Error) => setError(error.message)
    );

  return (
    <div className="flex flex-wrap items-center gap-4">
      <Choice label="Decimal sign" options={DECIMAL_SIGNS} used={reading.decimal} chosen={reading.chosen.decimal} onChoose={(decimal) => readAgain({ decimal: decimal as ReadingChoice['decimal'] })} />
      {reading.encoding && (
        <Choice label="Text encoding" options={ENCODINGS} used={reading.encoding} chosen={reading.chosen.encoding} onChoose={(encoding) => readAgain({ encoding })} />
      )}
    </div>
  );
}
