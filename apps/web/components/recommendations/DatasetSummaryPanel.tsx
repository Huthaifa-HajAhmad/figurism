'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { buttonClass } from '@/components/ui/Button';
import { summarizeDataset } from '@/lib/ai/dataset-summary';
import { useDataStore } from '@/stores/data-store';
import { useTemplateStore } from '@/stores/template-store';

function Findings({ title, items }: { title: string; items: string[] }) {
  if (items.length === 0) return null;
  return (
    <section className="bg-surface-elevated p-5 rounded-lg border border-border">
      <h4 className="text-base font-semibold mb-2">{title}</h4>
      <ul className="space-y-2 text-sm text-text-secondary list-disc ml-5">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </section>
  );
}

function SummaryContent() {
  const { parsedData } = useDataStore();
  const { selectTemplate } = useTemplateStore();
  const summary = useMemo(
    () => parsedData && summarizeDataset(parsedData.headers, parsedData.rows, parsedData.columns),
    [parsedData]
  );

  if (!summary) {
    return (
      <p className="text-sm text-text-secondary text-center py-6">
        <Link href="/upload" className="text-accent underline">Upload a dataset</Link> to see its summary.
      </p>
    );
  }

  return (
    <div className="space-y-6">
      <p className="text-sm text-text-primary">{summary.datasetSummary}</p>
      <Findings title="Data Quality" items={summary.dataQuality} />
      <Findings title="Statistics" items={summary.statistics} />

      {summary.suggestedFigures.length > 0 && (
        <section className="bg-surface-elevated p-5 rounded-lg border border-border">
          <h4 className="text-base font-semibold mb-2">Figures You Can Make</h4>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {summary.suggestedFigures.map((figure) => (
              <div key={figure.templateId} className="p-4 border border-border rounded-md bg-canvas flex flex-col justify-between gap-3">
                <div>
                  <h5 className="text-sm font-semibold">{figure.templateName}</h5>
                  <p className="text-xs text-text-secondary mt-1">
                    {Object.entries(figure.suggestedMappings).map(([slot, column]) => `${slot}: ${column}`).join(' · ')}
                  </p>
                </div>
                <Link
                  href="/editor"
                  onClick={() => selectTemplate({ id: figure.templateId, name: figure.templateName }, figure.suggestedMappings)}
                  className={buttonClass('primary')}
                >
                  Create in Studio
                </Link>
              </div>
            ))}
          </div>
        </section>
      )}

      <p className="text-xs text-text-secondary">
        These numbers are counted from your data. They do not explain the biology, and a correlation does
        not prove that one thing causes another.
      </p>
    </div>
  );
}

export function DatasetSummaryPanel() {
  const [isOpen, setIsOpen] = useState(false);
  const Chevron = isOpen ? ChevronUp : ChevronDown;

  return (
    <div className="border border-border rounded-lg overflow-hidden mb-8">
      <button
        type="button"
        aria-expanded={isOpen}
        className="w-full text-left px-6 py-4 bg-surface-elevated flex justify-between items-center hover:bg-surface transition-colors"
        onClick={() => setIsOpen(!isOpen)}
      >
        <span>
          <span className="block text-h2 font-semibold">Dataset Summary</span>
          <span className="block text-xs text-text-secondary">
            Data quality, groups and correlations. Calculated in your browser; nothing is sent anywhere.
          </span>
        </span>
        <Chevron className="w-5 h-5 text-text-secondary" />
      </button>

      {isOpen && (
        <div className="p-6 border-t border-border">
          <SummaryContent />
        </div>
      )}
    </div>
  );
}
