'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { TemplateConfig } from '../../lib/templates/schema';
import { useTemplateStore } from '../../stores/template-store';
import { BarChart, ScatterChart, LineChart, Table, AreaChart } from 'lucide-react';

interface TemplateCardProps {
  template: TemplateConfig;
  compatibility?: {
    score: number;
    reason: string;
  };
}

const ICONS: Record<string, React.ReactNode> = {
  'bar-chart': <BarChart className="w-8 h-8 text-[#0D7377]" />,
  'scatter-plot': <ScatterChart className="w-8 h-8 text-[#0D7377]" />,
  'line-chart': <LineChart className="w-8 h-8 text-[#0D7377]" />,
  'box-plot': <AreaChart className="w-8 h-8 text-[#0D7377]" />,
  'heatmap': <Table className="w-8 h-8 text-[#0D7377]" />,
};

export function TemplateCard({ template, compatibility }: TemplateCardProps) {
  const router = useRouter();
  const { selectTemplate, selectedTemplateId } = useTemplateStore();
  
  const isSelected = selectedTemplateId === template.id;

  const handleSelect = () => {
    selectTemplate(template);
    router.push('/editor');
  };

  return (
    <div className={`p-4 rounded-xl border transition-all duration-200 cursor-pointer ${
      isSelected ? 'border-[#0D7377] bg-[#0D7377]/5 shadow-md' : 'border-neutral-200 bg-white hover:border-[#0D7377]/50 hover:shadow-sm'
    }`} onClick={handleSelect}>
      <div className="flex items-start justify-between mb-4">
        <div className="p-3 bg-[#FAFAF8] rounded-lg border border-neutral-100">
          {ICONS[template.id] || <BarChart className="w-8 h-8 text-[#0D7377]" />}
        </div>
        <span className="text-xs font-semibold px-2 py-1 rounded-full bg-[#0D7377]/10 text-[#0D7377] uppercase tracking-wider">
          {template.category}
        </span>
      </div>
      
      <h2 className="font-serif text-xl font-medium text-neutral-900 mb-1">{template.name}</h2>
      <p className="text-sm text-neutral-500 line-clamp-2 mb-3">{template.description}</p>
      
      <div className="mt-4 pt-4 border-t border-neutral-100">
        <p className="text-xs text-neutral-600">
          <span className="font-medium text-neutral-900">Best for: </span>
          {template.bestFor}
        </p>
      </div>

      {compatibility && (
        <div className="mt-3">
           <span className={`text-xs px-2 py-1 rounded font-medium ${
             compatibility.score > 20 ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'
           }`}>
             {compatibility.score > 20 ? 'Good fit for your data' : 'Possible with your data'}
           </span>
        </div>
      )}
      
      <button 
        className={`w-full mt-4 py-2 rounded-lg text-sm font-medium transition-colors ${
          isSelected 
            ? 'bg-[#0D7377] text-white' 
            : 'bg-[#FAFAF8] text-neutral-700 hover:bg-neutral-100 border border-neutral-200'
        }`}
        onClick={(e) => {
          e.stopPropagation();
          handleSelect();
        }}
      >
        {isSelected ? 'Open in Editor' : 'Select Template'}
        <span className="sr-only">: {template.name}</span>
      </button>
    </div>
  );
}
