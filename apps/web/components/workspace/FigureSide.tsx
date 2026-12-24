import React from 'react';
import { TabList, TabPanel } from '@/components/ui/Tabs';
import { FixList } from '@/components/fixes/FixList';
import type { FixView } from '@/components/fixes/useFixView';
import { SidePanel } from './SidePanel';
import type { SideTool } from './workspace-view';

interface FigureSideProps {
  side: SideTool;
  onChange: (side: SideTool) => void;
  fixes: FixView;
  /** Suggested settings, shown in the list of fixes. */
  suggestions?: React.ReactNode;
  /** The list of parts that have settings. A page with only one list of settings has none. */
  parts?: React.ReactNode;
  /** The settings. */
  children: React.ReactNode;
}

/** The panel at the right side: what to fix, or the settings. */
export function FigureSide({ side, onChange, fixes, suggestions, parts, children }: FigureSideProps) {
  const count = fixes.list.open.length;
  const tabs = [
    { id: 'fixes', content: <>Fixes{count > 0 && <span className="ml-1.5 rounded-sm bg-warning-light px-1.5 text-xs text-warning">{count}</span>}</> },
    { id: 'settings', content: 'Settings' },
  ] as const;
  return (
    <SidePanel label="Fixes and settings">
      <TabList name="side" label="Fixes and settings" tabs={tabs} active={side} onChange={onChange} className="flex-none px-2" tabClassName="h-11 px-2.5 text-[15px]" />
      {side === 'settings' && parts && <div className="flex-none border-b border-border px-3 py-2.5">{parts}</div>}
      <div data-scroll className="flex-1 overflow-y-auto">
        <TabPanel name="side" active={side} className="px-[18px] py-5">
          {side === 'settings' ? children : <FixList fixes={fixes.list} chosen={fixes.chosen} onPoint={fixes.point} suggestions={suggestions} />}
        </TabPanel>
      </div>
    </SidePanel>
  );
}
