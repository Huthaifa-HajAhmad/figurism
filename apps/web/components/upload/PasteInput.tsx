'use client';

import React, { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { FIELD_CLASS } from '@/components/ui/field';
import { useDataStore } from '@/stores/data-store';
import { parseText } from '@/lib/parser/csv-parser';

export function PasteInput() {
  const [text, setText] = useState('');
  const { loadData, setLoading, setError, resetData } = useDataStore();

  const handleParse = async () => {
    if (!text.trim()) return;
    
    resetData();
    setLoading(true);

    try {
      loadData(parseText(text));
    } catch (err: any) {
      setError(err.message || 'Failed to parse data.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col space-y-4">
      <textarea
        aria-label="Data to paste"
        className={`${FIELD_CLASS} h-64 p-4 font-mono resize-none`}
        placeholder="patient_id, age, gender, blood_pressure&#10;P001, 45, M, 120/80&#10;P002, 34, F, 110/75"
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      <div className="flex justify-end">
        <Button variant="primary" size="md" onClick={handleParse} disabled={!text.trim()}>Parse Data</Button>
      </div>
    </div>
  );
}
