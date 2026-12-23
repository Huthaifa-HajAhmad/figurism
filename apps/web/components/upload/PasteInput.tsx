'use client';

import React, { useState } from 'react';
import { useDataStore } from '@/stores/data-store';
import { parseText } from '@/lib/parser/csv-parser';
import { detectPii } from '@/lib/pii/detector';

export function PasteInput() {
  const [text, setText] = useState('');
  const { setRawText, setParsedData, setPiiScanResult, setLoading, setError, resetData } = useDataStore();

  const handleParse = async () => {
    if (!text.trim()) return;
    
    resetData();
    setLoading(true);
    setRawText(text);

    try {
      const parsedData = await parseText(text);
      setParsedData(parsedData);
      
      const piiScanResult = detectPii(parsedData.headers, parsedData.rows);
      if (piiScanResult.hasPii) {
        setPiiScanResult(piiScanResult);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to parse data.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col space-y-4">
      <textarea
        className="w-full h-64 p-4 font-mono text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0D7377] resize-none"
        placeholder="patient_id, age, gender, blood_pressure&#10;P001, 45, M, 120/80&#10;P002, 34, F, 110/75"
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      <div className="flex justify-end">
        <button
          onClick={handleParse}
          disabled={!text.trim()}
          className="px-4 py-2 bg-[#0D7377] text-white rounded-lg hover:bg-[#0b5a5d] disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Parse Data
        </button>
      </div>
    </div>
  );
}
