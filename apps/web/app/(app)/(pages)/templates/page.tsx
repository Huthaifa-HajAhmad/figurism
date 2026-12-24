import React from 'react';
import { TemplateGallery } from '../../../components/templates/TemplateGallery';
import { AiRecommendations } from '@/components/recommendations/AiRecommendations';
import { DatasetSummaryPanel } from '@/components/recommendations/DatasetSummaryPanel';

export default function TemplatesPage() {
  return (
    <div className="p-8">
      <div className="max-w-6xl mx-auto mb-8">
        <h1 className="text-h1 font-semibold mb-1">Template Gallery</h1>
        <p className="text-text-secondary max-w-2xl">
          Choose from our collection of scientifically designed templates. All charts are configured for publication-quality output.
        </p>
      </div>

      <div className="max-w-6xl mx-auto">
        <AiRecommendations />
        <DatasetSummaryPanel />
      </div>

      <TemplateGallery />
    </div>
  );
}
