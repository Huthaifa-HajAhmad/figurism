import React from 'react';
import { TemplateGallery } from '../../../components/templates/TemplateGallery';
import { AiRecommendations } from '@/components/recommendations/AiRecommendations';
import { DatasetSummaryPanel } from '@/components/recommendations/DatasetSummaryPanel';

export default function TemplatesPage() {
  return (
    <div className="min-h-screen bg-[#FAFAF8] py-12 px-6">
      <div className="max-w-6xl mx-auto mb-10">
        <h1 className="font-serif text-4xl text-neutral-900 tracking-tight mb-4">Template Gallery</h1>
        <p className="text-lg text-neutral-600 max-w-2xl">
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
