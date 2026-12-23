'use client';

import React, { useMemo, useState } from 'react';
import { RecommendationCard } from './RecommendationCard';
import { QuickPreviewModal } from './QuickPreviewModal';
import { getQuickRecommendations } from '@/lib/ai/recommender';
import type { TemplateRecommendation } from '@/lib/ai/types';
import { useDataStore } from '@/stores/data-store';

const STARTING_POINTS: TemplateRecommendation[] = [
  {
    templateId: 'volcano-plot',
    templateName: 'Volcano Plot',
    rationale: 'Shows which genes changed, using fold change and p-values from a differential expression study.',
    suggestedMappings: {},
  },
  {
    templateId: 'scatter-plot',
    templateName: 'Scatter Plot',
    rationale: 'Compares two measurements of the same samples.',
    suggestedMappings: {},
  },
  {
    templateId: 'heatmap',
    templateName: 'Clustered Heatmap',
    rationale: 'Gives an overview of many genes across many samples.',
    suggestedMappings: {},
  },
];

export function AiRecommendations() {
  const { parsedData } = useDataStore();
  const [preview, setPreview] = useState<TemplateRecommendation | null>(null);

  const recommendations = useMemo(
    () => (parsedData ? getQuickRecommendations(parsedData.columns) : STARTING_POINTS),
    [parsedData]
  );

  return (
    <div className="w-full my-8">
      <h2 className="font-display text-2xl text-[#1A1918] mb-1">
        {parsedData ? 'Recommended for Your Data' : 'Good Starting Points'}
      </h2>
      <p className="text-sm text-text-secondary mb-4">
        {parsedData
          ? 'Fixed rules compare your column names and types with each template. Your data stays in this browser.'
          : 'Examples with built-in sample data. Upload a dataset to get suggestions for your own columns.'}
      </p>

      {recommendations.length === 0 && (
        <p className="p-4 border border-border rounded-xl bg-white text-sm text-text-secondary">
          No template fits these columns automatically. Choose one below and assign the columns yourself.
        </p>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {recommendations.map((recommendation, index) => (
          <RecommendationCard
            key={recommendation.templateId}
            rank={(index + 1) as 1 | 2 | 3}
            recommendation={recommendation}
            onPreview={() => setPreview(recommendation)}
          />
        ))}
      </div>

      {preview && <QuickPreviewModal recommendation={preview} onClose={() => setPreview(null)} />}
    </div>
  );
}
