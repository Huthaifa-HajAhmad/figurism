'use client';

import React from 'react';
import Link from 'next/link';
import { ChartRenderer } from '@/components/charts/ChartRenderer';
import type { TemplateRecommendation } from '@/lib/ai/types';
import { useTemplateStore } from '@/stores/template-store';
import { useTemplatePreview } from './useTemplatePreview';

interface RecommendationCardProps {
  rank: 1 | 2 | 3;
  recommendation: TemplateRecommendation;
  onPreview: () => void;
}

const BADGES = { 1: '🥇', 2: '🥈', 3: '🥉' };

export function RecommendationCard({ rank, recommendation, onPreview }: RecommendationCardProps) {
  const { templateId, templateName, rationale } = recommendation;
  const { selectTemplate } = useTemplateStore();
  const preview = useTemplatePreview(recommendation, 200);

  return (
    <div className="flex flex-col p-4 border border-border bg-white/90 shadow-sm hover:shadow-md rounded-xl backdrop-blur-sm gap-4 transition-all duration-200 hover:-translate-y-1">
      <div className="flex items-center gap-2">
        <span className="text-2xl">{BADGES[rank]}</span>
        <h3 className="font-display text-lg font-semibold text-[#0D7377]">{templateName}</h3>
      </div>
      
      {/* Live Thumbnail Canvas */}
      <div className="w-full h-36 bg-[#FAFAF8] rounded-lg overflow-hidden border border-border flex items-center justify-center p-2">
        <div className="w-full h-full flex items-center justify-center scale-90 origin-center pointer-events-none">
          <ChartRenderer 
            templateId={templateId} 
            data={preview.data} 
            config={{ title: '', mappings: preview.mappings, canvasData: preview.canvasData }} 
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
          onClick={() => selectTemplate({ id: templateId, name: templateName }, recommendation.suggestedMappings)}
          className="flex-1 py-2 px-3 text-xs font-medium bg-accent text-text-inverse rounded-md hover:bg-accent-hover transition-colors text-center"
        >
          Select
        </Link>
      </div>
    </div>
  );
}
