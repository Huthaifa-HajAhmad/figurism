import React from 'react';
import { TabList } from '@/components/ui/Tabs';
import { isHeatmap, isLollipop, isPedigree } from '@/lib/charts/chart-kind';

export type EditorTab = 'data' | 'axes' | 'marks' | 'annotations' | 'margins';

function axesTabName(chartType: string) {
  if (isPedigree(chartType)) return 'Structure';
  if (isHeatmap(chartType)) return 'Dimensions';
  return isLollipop(chartType) ? 'Residues & Y' : 'Axes & Ticks';
}

/** The parts of a figure that have settings, with their names for this chart type. */
export function editorParts(chartType: string): { id: EditorTab; content: string }[] {
  return [
    { id: 'data', content: 'Data' },
    { id: 'axes', content: axesTabName(chartType) },
    { id: 'marks', content: isPedigree(chartType) ? 'Symbols & Lines' : 'Marks' },
    { id: 'annotations', content: 'Annotations' },
    { id: 'margins', content: 'Margins' },
  ];
}

interface TabBarProps {
  chartType: string;
  activeTab: EditorTab | null;
  onChange: (tab: EditorTab) => void;
}

export function TabBar({ chartType, activeTab, onChange }: TabBarProps) {
  return (
    <TabList
      name="editor"
      label="Figure settings"
      tabs={editorParts(chartType)}
      active={activeTab}
      look="pills"
      onChange={onChange}
      className="flex-none"
      tabClassName="whitespace-nowrap"
    />
  );
}
