'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import { ChartRenderer } from '@/components/charts/ChartRenderer';
import { useDataStore } from '@/stores/data-store';
import { useTemplateStore } from '@/stores/template-store';

interface RecommendationCardProps {
  rank: 1 | 2 | 3;
  templateName: string;
  rationale: string;
  onPreview: () => void;
  templateId: string;
}

const DEFAULT_THUMBNAIL_DATA = [
  { x: -2.5, y: 0.0001, label: "PTEN", log2fc: -2.5, log2FoldChange: -2.5, pvalue: 0.0001, padj: 0.0001, category: "A", value: 10 },
  { x: 3.1, y: 0.00001, label: "EGFR", log2fc: 3.1, log2FoldChange: 3.1, pvalue: 0.00001, padj: 0.00001, category: "B", value: 25 },
  { x: 1.8, y: 0.004, label: "MYC", log2fc: 1.8, log2FoldChange: 1.8, pvalue: 0.004, padj: 0.004, category: "C", value: 15 },
  { x: -0.2, y: 0.45, label: "ACTB", log2fc: -0.2, log2FoldChange: -0.2, pvalue: 0.45, padj: 0.45, category: "D", value: 8 },
  { x: 0.1, y: 0.8, label: "GAPDH", log2fc: 0.1, log2FoldChange: 0.1, pvalue: 0.8, padj: 0.8, category: "E", value: 12 },
];

export function RecommendationCard({ rank, templateName, rationale, onPreview, templateId }: RecommendationCardProps) {
  const badge = rank === 1 ? '🥇' : rank === 2 ? '🥈' : '🥉';
  const { parsedData } = useDataStore();
  const { selectTemplate } = useTemplateStore();

  const previewData = useMemo(() => {
    if (parsedData && parsedData.headers.length > 0 && parsedData.rows.length > 0) {
      return parsedData.rows.slice(0, 30).map((row) => {
        const obj: Record<string, unknown> = {};
        parsedData.headers.forEach((h, idx) => {
          obj[h] = row[idx];
        });
        return obj;
      });
    }
    return DEFAULT_THUMBNAIL_DATA;
  }, [parsedData]);

  return (
    <div className="flex flex-col p-4 border border-border bg-white/90 shadow-sm hover:shadow-md rounded-xl backdrop-blur-sm gap-4 transition-all duration-200 hover:-translate-y-1">
      <div className="flex items-center gap-2">
        <span className="text-2xl">{badge}</span>
        <h3 className="font-display text-lg font-semibold text-[#0D7377]">{templateName}</h3>
      </div>
      
      {/* Live Thumbnail Canvas */}
      <div className="w-full h-36 bg-[#FAFAF8] rounded-lg overflow-hidden border border-border flex items-center justify-center p-2">
        <div className="w-full h-full flex items-center justify-center scale-90 origin-center pointer-events-none">
          <ChartRenderer 
            templateId={templateId} 
            data={previewData} 
            config={{ title: '' }} 
            width={260} 
            height={130} 
          />
        </div>
      </div>
      
      <p className="text-sm text-text-secondary flex-grow font-sans line-clamp-3">
        {rationale}
      </p>
      
      <div className="flex gap-2 mt-auto pt-2 border-t border-border/50">
        <button 
          onClick={onPreview}
          className="flex-1 py-2 px-3 text-xs font-medium border border-border text-text-primary rounded-md hover:bg-surface transition-colors"
        >
          👁 Quick View
        </button>
        <Link 
          href="/editor"
          onClick={() => selectTemplate({ id: templateId, name: templateName } as any)}
          className="flex-1 py-2 px-3 text-xs font-medium bg-accent text-text-inverse rounded-md hover:bg-accent-hover transition-colors text-center"
        >
          Select
        </Link>
      </div>
    </div>
  );
}
