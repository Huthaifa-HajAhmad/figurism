'use client';

import React, { useState } from 'react';
import { Dna, FileText, Network, ScatterChart, Users, type LucideIcon } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { sampleDatasets, getSampleDatasetContent } from '@/lib/sample-data/samples';
import { useDataStore } from '@/stores/data-store';
import { parseText } from '@/lib/parser/csv-parser';

const ICONS: Record<string, LucideIcon> = {
  deseq2: Dna,
  gwas: ScatterChart,
  cohort: Users,
  'pedigree-pro': Network,
};

export function SampleDataLoader() {
  const { loadData, setLoading, setError, resetData } = useDataStore();
  const [loadingId, setLoadingId] = useState<string | null>(null);

  const handleLoadSample = async (id: string, fileName: string) => {
    try {
      setLoading(true);
      setError(null);
      setLoadingId(id);
      resetData();

      const csvContent = await getSampleDatasetContent(id);
      loadData({ ...parseText(csvContent), fileName });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load sample dataset');
    } finally {
      setLoading(false);
      setLoadingId(null);
    }
  };

  return (
    <div className="bg-surface-elevated rounded-lg border border-border p-6 mb-8">
      <h2 className="text-h2 font-semibold mb-1">Try a Sample Dataset</h2>
      <p className="text-sm text-text-secondary mb-4">
        No data of your own at hand? Explore Figurism with one of these sample datasets.
      </p>
      
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {sampleDatasets.map((dataset) => {
          const Icon = ICONS[dataset.id] ?? FileText;
          return (
            <button
              key={dataset.id}
              onClick={() => handleLoadSample(dataset.id, dataset.fileName)}
              disabled={loadingId !== null}
              className="flex flex-col items-start gap-2 p-4 border border-border rounded-md text-left transition-colors hover:border-accent hover:bg-accent-subtle disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Icon className="w-5 h-5 text-accent" />
              <h3 className="text-sm font-semibold">{dataset.name}</h3>
              <p className="text-xs text-text-secondary flex-grow">{dataset.description}</p>
              <Badge>{dataset.rowCount} rows</Badge>
              {loadingId === dataset.id && (
                <span className="text-xs text-accent font-medium animate-pulse">Loading...</span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
