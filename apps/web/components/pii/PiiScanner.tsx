'use client';

import React, { useState } from 'react';
import { useDataStore } from '@/stores/data-store';
import { PiiReviewDialog } from './PiiReviewDialog';

export function PiiScanner() {
  const { piiScanResult } = useDataStore();
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  if (!piiScanResult || !piiScanResult.hasPii || piiScanResult.matches.length === 0) return null;

  return (
    <>
      <div className="flex items-center justify-between p-4 mb-6 border border-yellow-400 bg-yellow-50 text-yellow-800 rounded-lg">
        <div className="flex items-center space-x-3">
          <svg className="w-6 h-6 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
          <div>
            <h2 className="font-semibold text-sm">Potential PII Detected ({piiScanResult.matches.length} columns)</h2>
            <p className="text-xs mt-1">
              {piiScanResult.matches.map(col => `${col.columnName} (${col.piiType})`).join(', ')}
            </p>
          </div>
        </div>
        <button
          onClick={() => setIsDialogOpen(true)}
          className="px-4 py-2 text-sm bg-yellow-100 text-yellow-800 border border-yellow-400 rounded hover:bg-yellow-200 transition-colors"
        >
          Review & Strip PII
        </button>
      </div>

      <PiiReviewDialog 
        isOpen={isDialogOpen} 
        onClose={() => setIsDialogOpen(false)} 
      />
    </>
  );
}
