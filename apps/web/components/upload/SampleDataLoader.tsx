'use client';

import React, { useState } from 'react';
import { sampleDatasets, getSampleDatasetContent } from '@/lib/sample-data/samples';
import { useDataStore } from '@/stores/data-store';
import { parseText } from '@/lib/parser/csv-parser';

export function SampleDataLoader() {
  const { setRawText, setFileName, setParsedData, setLoading, setError, resetData } = useDataStore();
  const [loadingId, setLoadingId] = useState<string | null>(null);

  const handleLoadSample = async (id: string, fileName: string) => {
    try {
      setLoading(true);
      setError(null);
      setLoadingId(id);
      resetData();

      const csvContent = await getSampleDatasetContent(id);
      const parsed = parseText(csvContent);

      setRawText(csvContent);
      setFileName(fileName);
      setParsedData({ ...parsed, fileName });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load sample dataset');
    } finally {
      setLoading(false);
      setLoadingId(null);
    }
  };

  const icons: Record<string, string> = {
    'deseq2': '🧬',
    'gwas': '📊',
    'cohort': '👥',
    'pedigree-pro': '🌳',
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border p-6 mb-8">
      <h2 className="text-xl font-bold font-serif text-gray-900 mb-4">Try a Sample Dataset</h2>
      <p className="text-sm text-gray-600 mb-6">
        Don't have your own data ready? Use one of our realistic sample datasets to explore Figurism's capabilities.
      </p>
      
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {sampleDatasets.map((dataset) => (
          <button
            key={dataset.id}
            onClick={() => handleLoadSample(dataset.id, dataset.fileName)}
            disabled={loadingId !== null}
            className={`flex flex-col items-start p-4 border rounded-lg text-left transition-all hover:border-[#0D7377] hover:shadow-sm ${
              loadingId === dataset.id ? 'opacity-50 cursor-not-allowed' : ''
            }`}
          >
            <div className="flex items-center space-x-2 mb-2">
              <span className="text-2xl">{icons[dataset.id] || '📄'}</span>
              <h3 className="font-medium text-gray-900">{dataset.name}</h3>
            </div>
            <p className="text-xs text-gray-500 mb-3 flex-grow">{dataset.description}</p>
            <span className="text-xs font-mono bg-gray-100 text-gray-600 px-2 py-1 rounded">
              {dataset.rowCount} rows
            </span>
            {loadingId === dataset.id && (
              <span className="mt-2 text-xs text-[#0D7377] font-medium animate-pulse">Loading...</span>
            )}
          </button>
        ))}
      </div>
    </div>
  );
}
