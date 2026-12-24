'use client';

import React, { useState } from 'react';
import { Dialog } from '@/components/ui/Dialog';
import { DRAWING_TEXT } from '@/lib/pii/drawing';
import type { PiiMatch, PiiType } from '@/lib/pii/types';
import { useDataStore } from '@/stores/data-store';

const ACTION_LABELS: Record<PiiType, string> = {
  NAME: 'Replace with SUBJECT_001, SUBJECT_002, …',
  DATE_OF_BIRTH: 'Replace with the age in years',
  DATE: 'Keep only the year',
  MEDICAL_RECORD_NUMBER: 'Replace with MRN_001, MRN_002, …',
  EMAIL: 'Empty the column',
  PHONE: 'Empty the column',
  ADDRESS: 'Empty the column',
  SSN: 'Empty the column',
  NATIONAL_ID: 'Empty the column',
  FREE_TEXT: 'Empty the column (names inside text cannot be found reliably)',
};

const describeAction = ({ columnIndex, piiType }: PiiMatch) =>
  columnIndex === DRAWING_TEXT ? 'Draw the family again from the table, without its own texts' : ACTION_LABELS[piiType];

interface PiiReviewDialogProps {
  isOpen: boolean;
  onClose: () => void;
  /** Why the dialog opened, when the user did not open it. */
  reason?: string;
}

export function PiiReviewDialog({ isOpen, onClose, reason }: PiiReviewDialogProps) {
  const { piiScanResult, applyPiiStripping, setPiiScanResult } = useDataStore();
  const [keptColumns, setKeptColumns] = useState<number[]>([]);

  if (!isOpen || !piiScanResult) return null;

  const handleConfirm = () => {
    applyPiiStripping(piiScanResult.matches.filter((match) => !keptColumns.includes(match.columnIndex)));
    onClose();
  };

  const handleSkip = () => {
    setPiiScanResult({ ...piiScanResult, matches: [], hasPii: false }); // effectively skips
    onClose();
  };

  const toggleColumn = (index: number) =>
    setKeptColumns((kept) => (kept.includes(index) ? kept.filter((i) => i !== index) : [...kept, index]));

  return (
    <Dialog label="Review Personal Data" onClose={onClose} className="bg-white rounded-lg shadow-xl max-w-2xl">
      <div className="max-h-[90vh] flex flex-col">
        <div className="p-6 border-b">
          <h2 className="text-xl font-bold text-gray-900">Review Personal Data</h2>
          {reason && <p className="text-sm font-medium text-gray-900 mt-1">{reason}</p>}
          <p className="text-sm text-gray-600 mt-1">
            These columns may identify a person. Clear the check mark of a column that is not personal data to keep it unchanged.
          </p>
        </div>
        
        <div className="p-6 overflow-y-auto flex-1">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b text-sm text-gray-600">
                <th className="py-2 w-16">Strip</th>
                <th className="py-2">Column</th>
                <th className="py-2">Detected Type</th>
                <th className="py-2">What happens</th>
              </tr>
            </thead>
            <tbody>
              {piiScanResult.matches.map((col) => (
                <tr key={col.columnIndex} className="border-b last:border-0 text-sm">
                  <td className="py-3">
                    <input
                      type="checkbox"
                      aria-label={`Strip ${col.columnName}`}
                      checked={!keptColumns.includes(col.columnIndex)}
                      onChange={() => toggleColumn(col.columnIndex)}
                    />
                  </td>
                  <td className="py-3 font-medium text-gray-900">{col.columnName}</td>
                  <td className="py-3">
                    <span className="inline-block px-2 py-1 text-xs bg-red-100 text-red-800 rounded">{col.piiType.replace(/_/g, ' ')}</span>
                  </td>
                  <td className="py-3 text-gray-600">
                    {keptColumns.includes(col.columnIndex) ? 'Stays unchanged' : describeAction(col)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="p-6 border-t bg-gray-50 flex justify-end space-x-3">
          <button
            onClick={handleSkip}
            className="px-4 py-2 text-sm text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded"
          >
            Skip (Keep Original)
          </button>
          <button
            onClick={handleConfirm}
            className="px-4 py-2 text-sm bg-red-600 text-white rounded hover:bg-red-700"
          >
            Strip Selected Columns
          </button>
        </div>
      </div>
    </Dialog>
  );
}
