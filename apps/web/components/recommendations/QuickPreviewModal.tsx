'use client';

import React from 'react';
import { ChartRenderer } from '@/components/charts/ChartRenderer';
import { Dialog } from '@/components/ui/Dialog';
import type { TemplateRecommendation } from '@/lib/ai/types';
import { useTemplateStore } from '@/stores/template-store';
import { useTemplatePreview } from './useTemplatePreview';
import Link from 'next/link';

interface QuickPreviewModalProps {
  recommendation: TemplateRecommendation;
  onClose: () => void;
}

export function QuickPreviewModal({ recommendation, onClose }: QuickPreviewModalProps) {
  const { templateId, templateName, suggestedMappings } = recommendation;
  const { selectTemplate } = useTemplateStore();
  const { data, mappings, canvasData } = useTemplatePreview(recommendation);

  return (
    <Dialog
      label={`Preview: ${templateName}`}
      onClose={onClose}
      className="bg-[#FAFAF8] rounded-2xl shadow-2xl border border-border max-w-4xl backdrop:backdrop-blur-sm"
    >
      <div className="max-h-[90vh] flex flex-col">
        <div className="px-6 py-4 border-b border-border bg-white flex justify-between items-center">
          <div>
            <h2 className="font-display text-2xl text-accent">{templateName}</h2>
            <p className="text-xs text-text-secondary">Full-size preview</p>
          </div>
          <button 
            onClick={onClose}
            aria-label="Close preview"
            className="text-text-secondary hover:text-text-primary p-2 rounded-lg hover:bg-surface transition-colors"
          >
            ✕
          </button>
        </div>
        
        <div className="p-8 flex-grow overflow-auto flex items-center justify-center bg-[#FAFAF8] min-h-[450px]">
          <div className="bg-white p-4 rounded-xl shadow-md border border-border">
            <ChartRenderer 
              templateId={templateId} 
              data={data} 
              config={{ title: templateName, showGrid: true, mappings, canvasData }} 
              width={650} 
              height={420} 
            />
          </div>
        </div>
        
        <div className="px-6 py-4 border-t border-border bg-white flex justify-between items-center">
          <span className="text-xs text-text-secondary font-mono">
            {data.length} records
          </span>
          <div className="flex gap-3">
            <button 
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium border border-border text-text-secondary hover:text-text-primary rounded-lg hover:bg-surface transition-colors"
            >
              Close
            </button>
            <Link
              href="/editor"
              onClick={() => {
                selectTemplate({ id: templateId, name: templateName }, suggestedMappings);
                onClose();
              }}
              className="px-5 py-2 text-sm font-medium bg-accent text-text-inverse rounded-lg hover:bg-accent-hover transition-colors shadow-sm"
            >
              Open in Studio
            </Link>
          </div>
        </div>
      </div>
    </Dialog>
  );
}
