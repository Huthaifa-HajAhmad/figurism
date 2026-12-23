import React from 'react';
import { Maximize2, Paintbrush, Ruler, SlidersHorizontal, Sparkles } from 'lucide-react';
import { TabList } from '@/components/ui/Tabs';
import { isHeatmap, isLollipop, isPedigree } from './chart-kind';

export type EditorTab = 'data' | 'axes' | 'marks' | 'annotations' | 'margins';

function axesTabName(chartType: string) {
  if (isPedigree(chartType)) return 'Structure';
  if (isHeatmap(chartType)) return 'Dimensions';
  return isLollipop(chartType) ? 'Residues & Y' : 'Axes & Ticks';
}

interface TabBarProps {
  chartType: string;
  activeTab: EditorTab;
  onChange: (tab: EditorTab) => void;
}

export function TabBar({ chartType, activeTab, onChange }: TabBarProps) {
  const tabs = [
    { id: 'data', name: 'Data', icon: SlidersHorizontal },
    { id: 'axes', name: axesTabName(chartType), icon: Ruler },
    { id: 'marks', name: isPedigree(chartType) ? 'Symbols & Lines' : 'Marks', icon: Paintbrush },
    { id: 'annotations', name: 'Annotations', icon: Sparkles },
    { id: 'margins', name: 'Margins', icon: Maximize2 },
  ] as const;

  return (
    <TabList
      name="editor"
      label="Figure settings"
      tabs={tabs.map(({ id, name, icon: Icon }) => ({ id, content: <><Icon className="w-3.5 h-3.5" /><span>{name}</span></> }))}
      active={activeTab}
      onChange={onChange}
      className="items-center bg-gray-50/70 px-2 pt-2 gap-1 overflow-x-auto select-none"
      tabClassName="px-3 py-2 text-xs rounded-t flex items-center gap-1.5 whitespace-nowrap aria-selected:bg-white"
    />
  );
}
