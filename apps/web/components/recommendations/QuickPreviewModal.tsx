'use client';

import React from 'react';
import { X } from 'lucide-react';
import { ChartRenderer } from '@/components/charts/ChartRenderer';
import { Button, buttonClass } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { IconButton } from '@/components/ui/IconButton';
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
      className="max-w-4xl"
    >
      <div className="max-h-[90vh] flex flex-col">
        <div className="px-6 py-4 border-b border-border flex justify-between items-center">
          <div>
            <h2 className="text-h2 font-semibold">{templateName}</h2>
            <p className="text-xs text-text-secondary">Full-size preview</p>
          </div>
          <IconButton label="Close preview" onClick={onClose}><X className="w-5 h-5" /></IconButton>
        </div>
        
        <div className="p-8 flex-grow overflow-auto flex items-center justify-center bg-desk min-h-[450px]">
          <div className="bg-surface-elevated p-4 rounded-xs shadow-lg">
            <ChartRenderer 
              templateId={templateId} 
              data={data} 
              config={{ title: templateName, showGrid: true, mappings, canvasData }} 
              width={650} 
              height={420} 
            />
          </div>
        </div>
        
        <div className="px-6 py-4 border-t border-border flex justify-between items-center">
          <span className="text-xs text-text-secondary">
            {data.length} records
          </span>
          <div className="flex gap-3">
            <Button size="md" onClick={onClose}>Close</Button>
            <Link
              href="/editor"
              onClick={() => {
                selectTemplate({ id: templateId, name: templateName }, suggestedMappings);
                onClose();
              }}
              className={buttonClass('primary', 'md')}
            >
              Open in Studio
            </Link>
          </div>
        </div>
      </div>
    </Dialog>
  );
}
