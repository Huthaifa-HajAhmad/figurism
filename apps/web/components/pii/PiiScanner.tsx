'use client';

import React, { useState } from 'react';
import { TriangleAlert } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Notice } from '@/components/ui/Notice';
import { useDataStore } from '@/stores/data-store';
import { PiiReviewDialog } from './PiiReviewDialog';

export function PiiScanner() {
  const { piiScanResult } = useDataStore();
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  if (!piiScanResult || !piiScanResult.hasPii || piiScanResult.matches.length === 0) return null;

  return (
    <>
      <Notice tone="warning" className="flex items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-3">
          <TriangleAlert className="w-5 h-5 flex-shrink-0" />
          <div>
            <h2 className="font-semibold text-sm">Potential PII Detected ({piiScanResult.matches.length} columns)</h2>
            <p className="text-xs mt-1">
              {piiScanResult.matches.map(col => `${col.columnName} (${col.piiType})`).join(', ')}
            </p>
          </div>
        </div>
        <Button className="flex-shrink-0" onClick={() => setIsDialogOpen(true)}>Review & Strip PII</Button>
      </Notice>

      <PiiReviewDialog 
        isOpen={isDialogOpen} 
        onClose={() => setIsDialogOpen(false)} 
      />
    </>
  );
}
