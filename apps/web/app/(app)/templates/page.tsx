import React from 'react';
import { TemplateGallery } from '../../../components/templates/TemplateGallery';
import { Sparkles } from 'lucide-react';
import { AiRecommendations } from '@/components/recommendations/AiRecommendations';
import { FullAiAnalysisPanel } from '@/components/recommendations/FullAiAnalysisPanel';

export default function TemplatesPage() {
  return (
    <div className="min-h-screen bg-[#FAFAF8] py-12 px-6">
      <div className="max-w-6xl mx-auto mb-10">
        <h1 className="font-serif text-4xl text-neutral-900 tracking-tight mb-4">Template Gallery</h1>
        <p className="text-lg text-neutral-600 max-w-2xl">
          Choose from our collection of scientifically designed templates. All charts are configured for publication-quality output.
        </p>
      </div>

      <div className="max-w-6xl mx-auto mb-8 bg-[#0D7377]/10 border border-[#0D7377]/20 rounded-xl p-4 flex items-start gap-4">
        <div className="p-2 bg-[#0D7377] rounded-lg text-white">
          <Sparkles className="w-5 h-5" />
        </div>
        <div>
          <h4 className="font-semibold text-neutral-900 mb-1">AI Recommendations Active</h4>
          <p className="text-sm text-neutral-600">
            Based on your active dataset, we have ranked templates that are most compatible with your data shape and column names.
          </p>
        </div>
      </div>
      
      <div className="max-w-6xl mx-auto">
        <AiRecommendations />
        <FullAiAnalysisPanel />
      </div>

      <TemplateGallery />
    </div>
  );
}
