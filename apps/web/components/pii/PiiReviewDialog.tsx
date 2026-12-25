'use client';

import React, { useState } from 'react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { DRAWING_TEXT } from '@/lib/pii/drawing';
import { COLUMN_NAMES } from '@/lib/pii/person-names';
import type { ReplacedValues } from '@/lib/pii/replaced-values';
import type { PiiMatch, PiiScanResult, PiiType } from '@/lib/pii/types';
import { useDataStore } from '@/stores/data-store';

const ACTION_LABELS: Record<PiiType, string> = {
  NAME: 'Replace with SUBJECT_001, SUBJECT_002, …',
  DATE_OF_BIRTH: 'Replace with the age today. This is not the age at the time of the study.',
  DATE: 'Keep only the year',
  MEDICAL_RECORD_NUMBER: 'Replace with MRN_001, MRN_002, …',
  EMAIL: 'Empty the column',
  PHONE: 'Empty the column',
  ADDRESS: 'Empty the column',
  SSN: 'Empty the column',
  NATIONAL_ID: 'Empty the column',
  FREE_TEXT: 'Empty the column (names inside text cannot be found reliably)',
};

function describeAction({ columnIndex, piiType, sampleMatches }: PiiMatch, isKept: boolean, isTableChanged: boolean, source?: string): string {
  if (isKept && columnIndex === DRAWING_TEXT && isTableChanged) {
    return 'Draw the family again: the drawing repeats values of the table that you strip';
  }
  if (source) return isKept ? `Stays unchanged, like ${source}` : `Replace with the same numbers as in ${source}, so that people stay connected`;
  if (isKept) return 'Stays unchanged';
  if (columnIndex === COLUMN_NAMES) return `Replace names such as ${sampleMatches.join(', ')} with SUBJECT_001, SUBJECT_002, …`;
  return columnIndex === DRAWING_TEXT ? 'Draw the family again from the table, without its own texts' : ACTION_LABELS[piiType];
}

interface PiiReviewDialogProps {
  isOpen: boolean;
  onClose: () => void;
  /** Why the dialog opened, when the user did not open it. */
  reason?: string;
  /** Receives the values that were removed from the table. */
  onStripped?: (replaced: ReplacedValues) => void;
}

/** The choices of the user belong to one table, so they are forgotten when the dialog closes. */
export function PiiReviewDialog({ isOpen, ...props }: PiiReviewDialogProps) {
  const piiScanResult = useDataStore((state) => state.piiScanResult);
  return isOpen && piiScanResult ? <ReviewForm {...props} piiScanResult={piiScanResult} /> : null;
}

function ReviewForm({ onClose, reason, onStripped, piiScanResult }: Omit<PiiReviewDialogProps, 'isOpen'> & { piiScanResult: PiiScanResult }) {
  const { applyPiiStripping, keepPersonalData } = useDataStore();
  const [keptColumns, setKeptColumns] = useState<number[]>([]);
  // A linked column names the same people as its source, so one decision counts for both.
  const isKept = (match: PiiMatch) => keptColumns.includes(match.linkedTo ?? match.columnIndex);
  const sourceOf = ({ linkedTo }: PiiMatch) => piiScanResult.matches.find(({ columnIndex }) => columnIndex === linkedTo)?.columnName;
  const isTableChanged = piiScanResult.matches.some((match) => match.columnIndex !== DRAWING_TEXT && !isKept(match));

  const handleConfirm = () => {
    const replaced = applyPiiStripping(piiScanResult.matches.filter((match) => !isKept(match)));
    onStripped?.(replaced);
    onClose();
  };

  const handleSkip = () => {
    keepPersonalData();
    onClose();
  };

  const toggleColumn = (index: number) =>
    setKeptColumns((kept) => (kept.includes(index) ? kept.filter((i) => i !== index) : [...kept, index]));

  return (
    <Dialog label="Review Personal Data" onClose={onClose} className="max-w-2xl">
      <div className="max-h-[90vh] flex flex-col">
        <div className="px-6 pt-6 pb-4 border-b border-border">
          <h2 className="text-h2 font-semibold">Review Personal Data</h2>
          {reason && <p className="text-sm font-medium mt-1">{reason}</p>}
          <p className="text-sm text-text-secondary mt-1">
            These columns may identify a person. Clear the check mark of a column that is not personal data to keep it unchanged.
          </p>
        </div>
        
        <div className="p-6 overflow-y-auto flex-1">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-border text-xs text-text-secondary">
                <th className="py-2 w-16">Strip</th>
                <th className="py-2">Column</th>
                <th className="py-2">Detected Type</th>
                <th className="py-2">What happens</th>
              </tr>
            </thead>
            <tbody>
              {piiScanResult.matches.map((col) => (
                <tr key={col.columnIndex} className="border-b border-border last:border-0 text-sm">
                  <td className="py-3">
                    <input
                      type="checkbox"
                      aria-label={`Strip ${col.columnName}`}
                      checked={!isKept(col)}
                      disabled={col.linkedTo !== undefined}
                      onChange={() => toggleColumn(col.columnIndex)}
                    />
                  </td>
                  <td className="py-3 font-medium">{col.columnName}</td>
                  <td className="py-3">
                    <Badge tone="error">{col.piiType.replace(/_/g, ' ')}</Badge>
                  </td>
                  <td className="py-3 text-text-secondary">{describeAction(col, isKept(col), isTableChanged, sourceOf(col))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="px-6 py-4 border-t border-border flex justify-end gap-3">
          <Button variant="quiet" size="md" onClick={handleSkip}>Skip (Keep Original)</Button>
          <Button variant="danger" size="md" onClick={handleConfirm}>Strip Selected Columns</Button>
        </div>
      </div>
    </Dialog>
  );
}
