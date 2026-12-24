import React from 'react';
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
    { id: 'data', content: 'Data' },
    { id: 'axes', content: axesTabName(chartType) },
    { id: 'marks', content: isPedigree(chartType) ? 'Symbols & Lines' : 'Marks' },
    { id: 'annotations', content: 'Annotations' },
    { id: 'margins', content: 'Margins' },
  ] as const;

  return (
    <TabList
      name="editor"
      label="Figure settings"
      tabs={tabs}
      active={activeTab}
      onChange={onChange}
      className="flex-shrink-0 px-3 gap-0.5 overflow-x-auto"
      tabClassName="h-10 px-2 text-xs whitespace-nowrap"
    />
  );
}
