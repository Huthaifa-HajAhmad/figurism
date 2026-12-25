'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { TemplateConfig } from '../../lib/templates/schema';
import { useTemplateStore } from '../../stores/template-store';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { BarChart, ScatterChart, LineChart, Table, AreaChart } from 'lucide-react';

interface TemplateCardProps {
  template: TemplateConfig;
  /** Why the figure fits the open table. Only for suggested figures. */
  reason?: string;
  /** The columns that the reason names. The figure then uses them. */
  mappings?: Record<string, string>;
  /** True when the open table has columns of the right type. */
  isPossible?: boolean;
}

const ICONS: Record<string, React.ReactNode> = {
  'bar-chart': <BarChart className="w-5 h-5" />,
  'scatter-plot': <ScatterChart className="w-5 h-5" />,
  'embedding-plot': <ScatterChart className="w-5 h-5" />,
  'enrichment-dot-plot': <ScatterChart className="w-5 h-5" />,
  'line-chart': <LineChart className="w-5 h-5" />,
  'box-plot': <AreaChart className="w-5 h-5" />,
  'oncoprint': <Table className="w-5 h-5" />,
  'upset-plot': <BarChart className="w-5 h-5" />,
  'heatmap': <Table className="w-5 h-5" />,
};

export function TemplateCard({ template, reason, mappings, isPossible }: TemplateCardProps) {
  const router = useRouter();
  const { selectTemplate, selectedTemplateId } = useTemplateStore();
  
  const isSelected = selectedTemplateId === template.id;

  const handleSelect = () => {
    selectTemplate(template, mappings);
    router.push('/editor');
  };

  return (
    <div className={`p-4 rounded-lg border flex flex-col transition-colors cursor-pointer ${
      isSelected ? 'border-accent bg-accent-subtle' : 'border-border bg-surface-elevated hover:border-accent'
    }`} onClick={handleSelect}>
      <div className="flex items-start justify-between mb-3">
        <div className="p-2 bg-accent-light text-accent rounded-md">
          {ICONS[template.id] || <BarChart className="w-5 h-5" />}
        </div>
        <Badge className="capitalize">{template.category}</Badge>
      </div>
      
      <h3 className="text-base font-semibold mb-1">{template.name}</h3>
      <p className="text-sm text-text-secondary line-clamp-2 mb-3">{template.description}</p>
      
      <div className="pt-3 border-t border-border">
        <p className="text-xs text-text-secondary">
          <span className="font-medium text-text-primary">Best for: </span>
          {template.bestFor}
        </p>
      </div>

      {(reason || isPossible) && (
        <div className="mt-3 space-y-1">
          <Badge tone={reason ? 'success' : 'neutral'}>{reason ? 'Good fit for your data' : 'Possible with your data'}</Badge>
          {reason && <p className="text-xs text-text-secondary">{reason}</p>}
        </div>
      )}
      
      <Button
        variant={isSelected ? 'primary' : 'secondary'}
        className="w-full mt-4"
        onClick={(e) => {
          e.stopPropagation();
          handleSelect();
        }}
      >
        {isSelected ? 'Open in Editor' : 'Select Template'}
        <span className="sr-only">: {template.name}</span>
      </Button>
    </div>
  );
}
