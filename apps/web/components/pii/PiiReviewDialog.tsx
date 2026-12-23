'use client';

import React from 'react';
import { useDataStore } from '@/stores/data-store';

interface PiiReviewDialogProps {
  isOpen: boolean;
  onClose: () => void;
}

export function PiiReviewDialog({ isOpen, onClose }: PiiReviewDialogProps) {
  const { piiScanResult, applyPiiStripping, setPiiScanResult } = useDataStore();

  if (!isOpen || !piiScanResult) return null;

  const handleConfirm = () => {
    applyPiiStripping();
    onClose();
  };

  const handleSkip = () => {
    setPiiScanResult({ ...piiScanResult, matches: [], hasPii: false }); // effectively skips
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
      <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden">
        <div className="p-6 border-b">
          <h2 className="text-xl font-bold text-gray-900">Review PII Findings</h2>
          <p className="text-sm text-gray-500 mt-1">
            We detected potential Personally Identifiable Information in your dataset. It is highly recommended to strip or anonymize this data before proceeding.
          </p>
        </div>
        
        <div className="p-6 overflow-y-auto flex-1">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b text-sm text-gray-500">
                <th className="py-2">Column</th>
                <th className="py-2">Detected Type</th>
                <th className="py-2">Strategy</th>
              </tr>
            </thead>
            <tbody>
              {piiScanResult.matches.map((col, idx) => (
                <tr key={idx} className="border-b last:border-0 text-sm">
                  <td className="py-3 font-medium text-gray-900">{col.columnName}</td>
                  <td className="py-3">
                    <span className="inline-block px-2 py-1 text-xs bg-red-100 text-red-800 rounded">{col.piiType}</span>
                  </td>
                  <td className="py-3 text-gray-600 capitalize">{col.recommendation.replace(/_/g, ' ')}</td>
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
            Confirm & Strip PII
          </button>
        </div>
      </div>
    </div>
  );
}
