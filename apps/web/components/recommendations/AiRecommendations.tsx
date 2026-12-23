'use client';

import React, { useEffect, useState, useMemo } from 'react';
import { RecommendationCard } from './RecommendationCard';
import { QuickPreviewModal } from './QuickPreviewModal';
import { useAiStore } from '@/stores/ai-store';
import { useDataStore } from '@/stores/data-store';

export function AiRecommendations() {
  const { parsedData } = useDataStore();
  const { quickRecommendations, quickLoading, fetchQuickRecommendations } = useAiStore();
  const [previewTemplate, setPreviewTemplate] = useState<{ id: string; name: string } | null>(null);

  useEffect(() => {
    if (parsedData && parsedData.columns.length > 0) {
      fetchQuickRecommendations(parsedData.columns, parsedData.rowCount, parsedData.fileName);
    }
  }, [parsedData, fetchQuickRecommendations]);

  const activeRecs = useMemo(() => {
    if (quickRecommendations && quickRecommendations.length > 0) {
      return quickRecommendations;
    }
    // Fallback default recommendations if no data is uploaded yet
    return [
      {
        templateId: 'volcano-plot',
        templateName: 'Volcano Plot',
        badge: '1st' as const,
        confidenceScore: 95,
        category: 'Genomics',
        rationale: 'Highlights significant changes effectively, ideal for differential expression data with fold change and p-values.',
        suggestedMappings: { x: 'log2FoldChange', y: 'padj' }
      },
      {
        templateId: 'scatter-plot',
        templateName: 'Scatter Plot',
        badge: '2nd' as const,
        confidenceScore: 88,
        category: 'Universal',
        rationale: 'Optimal for evaluating correlation and clustering across continuous variables.',
        suggestedMappings: { x: 'x_value', y: 'y_value' }
      },
      {
        templateId: 'heatmap',
        templateName: 'Clustered Heatmap',
        badge: '3rd' as const,
        confidenceScore: 82,
        category: 'Biomedical',
        rationale: 'Provides an overview of expression intensity and sample correlation patterns.',
        suggestedMappings: { x: 'sample', y: 'gene' }
      },
    ];
  }, [quickRecommendations]);

  return (
    <div className="w-full my-8">
      <h2 className="font-display text-2xl text-[#1A1918] mb-4">Top AI Recommendations</h2>
      
      {quickLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3].map(i => (
            <div key={i} className="animate-pulse flex flex-col p-4 border border-border bg-white/50 rounded-xl gap-4 h-64">
              <div className="h-6 bg-gray-200 rounded w-1/2"></div>
              <div className="h-32 bg-gray-200 rounded w-full"></div>
              <div className="h-4 bg-gray-200 rounded w-3/4"></div>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {activeRecs.slice(0, 3).map((rec, index) => {
            const rank = (index + 1) as 1 | 2 | 3;
            return (
              <RecommendationCard 
                key={rec.templateId}
                rank={rank}
                templateId={rec.templateId}
                templateName={rec.templateName}
                rationale={rec.rationale}
                onPreview={() => setPreviewTemplate({ id: rec.templateId, name: rec.templateName })}
              />
            );
          })}
        </div>
      )}

      <QuickPreviewModal 
        isOpen={!!previewTemplate}
        onClose={() => setPreviewTemplate(null)}
        templateId={previewTemplate?.id || ''}
        templateName={previewTemplate?.name || ''}
      />
    </div>
  );
}
