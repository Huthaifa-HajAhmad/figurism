'use client';

import React, { useCallback, useRef, useState } from 'react';
import { CloudUpload } from 'lucide-react';
import { useDataStore } from '@/stores/data-store';
import { parseFile } from '@/lib/parser/csv-parser';

export function FileDropzone() {
  const [isDragActive, setIsDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { loadData, setLoading, setError, resetData } = useDataStore();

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
    const validExtensions = /\.(xlsx|csv|tsv|txt|ppro|ped|fam|json)$/i;

    if (/\.xls$/i.test(file.name)) {
      setError('Old Excel files (.xls) cannot be read. Open the file in Excel and save it as .xlsx.');
      return;
    }

    if (!validTypes.includes(file.type) && !file.name.match(validExtensions)) {
      setError('Invalid file type. Please upload a .xlsx, .csv, .tsv, .txt, .ppro, .ped, .fam, or .json file.');
      setLoading(false);
      return;
    }

    try {
      if (/\.xlsx$/i.test(file.name)) {
        // The Excel reader is loaded only when somebody needs it, so the page stays small.
        const { readWorkbook } = await import('@/lib/parser/xlsx-parser');
        const sheets = await readWorkbook(file);
        loadData(sheets[0], sheets);
      } else {
        loadData(await parseFile(file));
      }
    } catch (err: any) {
      setError(err.message || 'Failed to parse file.');
    } finally {
      setLoading(false);
    }
  }, [loadData, setLoading, setError, resetData]);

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
      className={`p-10 border border-dashed rounded-md flex flex-col items-center justify-center transition-colors cursor-pointer select-none ${
        isDragActive
          ? 'border-accent bg-accent-light'
          : 'border-border-strong hover:bg-accent-subtle hover:border-accent'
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
        accept=".xlsx,.csv,.tsv,.txt,.ppro,.ped,.fam,.json,text/csv,text/tab-separated-values,text/plain,application/json"
        onChange={handleFileInputChange}
        className="hidden"
      />
      <CloudUpload className="w-8 h-8 mb-2 text-accent pointer-events-none" strokeWidth={1.5} />
      <p className="text-sm font-medium pointer-events-none">
        Drag and drop your file here, or <span className="text-accent underline">browse</span>
      </p>
      <p className="text-xs text-text-secondary mt-1 pointer-events-none">
        Supports .xlsx, .csv, .tsv, .txt, .ppro, .ped, .fam, .json
      </p>
    </div>
  );
}
