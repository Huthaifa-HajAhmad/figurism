import React from 'react';
import { TabPanel } from '@/components/ui/Tabs';
import { chartGroups } from '@/lib/charts/groups';
import { AnnotationsTab } from './tabs/AnnotationsTab';
import { AxesTab } from './tabs/AxesTab';
import { DataTab } from './tabs/DataTab';
import { MarginsTab } from './tabs/MarginsTab';
import { MarksTab } from './tabs/MarksTab';
import type { EditorTab } from './TabBar';
import type { AnnotationDrafts } from './useAnnotationDrafts';
import type { FigureEditor } from './useFigureEditor';

interface PartSettingsProps {
  editor: FigureEditor;
  drafts: AnnotationDrafts;
  part: EditorTab;
  className?: string;
}

/** The settings of one part of the figure. */
export function PartSettings({ editor, drafts, part, className }: PartSettingsProps) {
  const { chartType, data, mappings } = editor;
  return (
    <TabPanel name="editor" active={part} className={className}>
      {part === 'data' && <DataTab {...editor} />}
      {part === 'axes' && <AxesTab {...editor} />}
      {part === 'marks' && (
        <MarksTab {...editor} groupCount={chartGroups(chartType, data, mappings).length} errorColumn={mappings.yError} />
      )}
      {part === 'annotations' && <AnnotationsTab editor={editor} drafts={drafts} />}
      {part === 'margins' && <MarginsTab {...editor} />}
    </TabPanel>
  );
}
