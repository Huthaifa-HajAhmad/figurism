import React from 'react';
import { TabPanel } from '@/components/ui/Tabs';
import { chartGroups, smallestGroupSize } from '@/lib/charts/groups';
import { AnnotationsTab } from './tabs/AnnotationsTab';
import { AxesTab } from './tabs/AxesTab';
import { DataTab } from './tabs/DataTab';
import { MarginsTab } from './tabs/MarginsTab';
import { MarksTab, type PaperColors } from './tabs/MarksTab';
import type { EditorTab } from './TabBar';
import type { AnnotationDrafts } from './useAnnotationDrafts';
import type { FigureEditor } from './useFigureEditor';

interface PartSettingsProps {
  editor: FigureEditor;
  drafts: AnnotationDrafts;
  part: EditorTab;
  /** The colors that the paper gives to the chart, and the page where they can be changed. */
  paperColors?: PaperColors;
  className?: string;
}

/** The settings of one part of the figure. */
export function PartSettings({ editor, drafts, part, paperColors, className }: PartSettingsProps) {
  const { chartType, data, mappings } = editor;
  return (
    <TabPanel name="editor" active={part} className={className}>
      {part === 'data' && <DataTab {...editor} />}
      {part === 'axes' && <AxesTab {...editor} />}
      {part === 'marks' && (
        <MarksTab
          {...editor} groupCount={chartGroups(chartType, data, mappings).length} smallestGroup={smallestGroupSize(chartType, data, mappings)}
          errorColumn={mappings.yError} paperColors={paperColors}
        />
      )}
      {part === 'annotations' && <AnnotationsTab editor={editor} drafts={drafts} />}
      {part === 'margins' && <MarginsTab {...editor} />}
    </TabPanel>
  );
}
