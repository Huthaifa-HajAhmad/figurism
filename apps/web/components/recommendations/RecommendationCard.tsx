'use client';

import React from 'react';
import Link from 'next/link';
import { Eye } from 'lucide-react';
import { ChartRenderer } from '@/components/charts/ChartRenderer';
import { Button, buttonClass } from '@/components/ui/Button';
import type { TemplateRecommendation } from '@/lib/ai/types';
import { useTemplateStore } from '@/stores/template-store';
import { useTemplatePreview } from './useTemplatePreview';

interface RecommendationCardProps {
  recommendation: TemplateRecommendation;
  onPreview: () => void;
}

export function RecommendationCard({ recommendation, onPreview }: RecommendationCardProps) {
  const { templateId, templateName, rationale } = recommendation;
  const { selectTemplate } = useTemplateStore();
  const preview = useTemplatePreview(recommendation, 200);

  return (
    <div className="flex flex-col p-4 border border-border bg-surface-elevated rounded-lg gap-3">
      <h3 className="text-base font-semibold">{templateName}</h3>
      
      {/* Live Thumbnail Canvas */}
      <div className="w-full h-36 rounded-md overflow-hidden flex items-center justify-center p-2">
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
      
      <p className="text-sm text-text-secondary flex-grow">
        {rationale}
      </p>
      
      <div className="flex gap-2 mt-auto pt-1">
        <Button className="flex-1" onClick={onPreview}><Eye className="w-4 h-4" />Quick View<span className="sr-only">: {templateName}</span></Button>
        <Link 
          href="/editor"
          onClick={() => selectTemplate({ id: templateId, name: templateName }, recommendation.suggestedMappings)}
          className={`${buttonClass('primary')} flex-1`}
        >
          Select<span className="sr-only">: {templateName}</span>
        </Link>
      </div>
    </div>
  );
}
