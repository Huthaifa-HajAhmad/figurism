'use client';

import React, { useCallback, useRef, useState } from 'react';
import { useDataStore } from '@/stores/data-store';
import { parseFile } from '@/lib/parser/csv-parser';
import { detectPii } from '@/lib/pii/detector';

export function FileDropzone() {
  const [isDragActive, setIsDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { setFileName, setParsedData, setPiiScanResult, setLoading, setError, resetData } = useDataStore();

  const processFile = useCallback(async (file: File) => {
    resetData();
    setLoading(true);

    const validTypes = [
      'text/csv',
      'text/tab-separated-values',
      'text/plain',
      'application/json',
      'text/json',
    ];
    const validExtensions = /\.(csv|tsv|txt|ppro|ped|fam|json)$/i;

    if (!validTypes.includes(file.type) && !file.name.match(validExtensions)) {
      setError('Invalid file type. Please upload a .csv, .tsv, .txt, .ppro, .ped, .fam, or .json file.');
      setLoading(false);
      return;
    }

    setFileName(file.name);

    try {
      const parsedData = await parseFile(file);
      setParsedData(parsedData);

      const piiScanResult = detectPii(parsedData.headers, parsedData.rows);
      if (piiScanResult.hasPii) {
        setPiiScanResult(piiScanResult);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to parse file.');
    } finally {
      setLoading(false);
    }
  }, [setFileName, setParsedData, setPiiScanResult, setLoading, setError, resetData]);

  const handleDrop = useCallback(async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragActive(false);

    const file = e.dataTransfer.files[0];
    if (file) {
      await processFile(file);
    }
  }, [processFile]);

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processFile(file);
    }
    // reset input value so re-uploading same file triggers change
    e.target.value = '';
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragActive(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragActive(false);
  };

  return (
    <div
      onClick={() => fileInputRef.current?.click()}
      onDrop={handleDrop}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      className={`p-10 border-2 border-dashed rounded-lg flex flex-col items-center justify-center transition-all cursor-pointer select-none ${
        isDragActive
          ? 'border-[#0D7377] bg-[#0D7377]/10 scale-[1.01]'
          : 'border-gray-300 bg-white hover:bg-gray-50 hover:border-gray-400'
      }`}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          fileInputRef.current?.click();
        }
      }}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept=".csv,.tsv,.txt,.ppro,.ped,.fam,.json,text/csv,text/tab-separated-values,text/plain,application/json"
        onChange={handleFileInputChange}
        className="hidden"
      />
      <div className="text-gray-500 mb-2 pointer-events-none">
        <svg className="w-10 h-10 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
        </svg>
      </div>
      <p className="text-sm text-gray-700 font-medium pointer-events-none">
        Drag and drop your file here, or <span className="text-[#0D7377] underline">browse</span>
      </p>
      <p className="text-xs text-gray-500 mt-1 pointer-events-none">
        Supports .csv, .tsv, .txt, .ppro, .ped, .fam, .json
      </p>
    </div>
  );
}
