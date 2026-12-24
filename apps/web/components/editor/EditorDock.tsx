import React from 'react';
import { ListChecks, Table2 } from 'lucide-react';
import type { Workspace } from '@/components/workspace/useWorkspace';
import { WorkspaceTools } from '@/components/workspace/WorkspaceTools';
import type { Destination } from '@/components/workspace/goto-search';

interface EditorDockProps {
  workspace: Workspace;
  fixCount: number;
  findDestinations: () => Destination[];
  /** The list of parts. It is here only while the settings panel is closed. */
  children: React.ReactNode;
}

export function EditorDock({ workspace, fixCount, findDestinations, children }: EditorDockProps) {
  const { view, toggle } = workspace;
  return (
    <>
      {view.side !== 'settings' && (
        <div className="max-w-full rounded-[11px] bg-surface-elevated p-1 shadow-float max-tablet:hidden">{children}</div>
      )}
      <WorkspaceTools
        workspace={workspace}
        ownTools={[
          { id: 'table', name: 'Table', icon: Table2, shortcut: 'T', isOn: view.isTableOpen, onPress: () => toggle('table') },
          { id: 'fixes', name: 'Fixes', icon: ListChecks, shortcut: 'X', isOn: view.side === 'fixes', count: fixCount, onPress: () => toggle('fixes') },
        ]}
        findDestinations={findDestinations}
      />
    </>
  );
}
