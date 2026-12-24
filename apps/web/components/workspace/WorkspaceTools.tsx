import React, { useState } from 'react';
import { Focus, Search, SlidersHorizontal } from 'lucide-react';
import { Dock, type DockTool } from './Dock';
import { GoTo } from './GoTo';
import type { Destination } from './goto-search';
import { useKeySwitch } from './useKeySwitch';
import type { Workspace } from './useWorkspace';
import { useWorkspaceKeys } from './useWorkspaceKeys';

interface WorkspaceToolsProps {
  workspace: Workspace;
  /** The tools that only this page has. */
  ownTools: DockTool[];
  /** Called when "Go to" opens, because the list can be long. */
  findDestinations: () => Destination[];
  /** Closes something that only this page has. Returns false when nothing was open. */
  closeOwn?: () => boolean;
}

/** The dock, the keys that do the same, and "Go to". */
export function WorkspaceTools({ workspace, ownTools, findDestinations, closeOwn }: WorkspaceToolsProps) {
  const { view, toggle, toggleFocus, back } = workspace;
  const [destinations, setDestinations] = useState<Destination[] | null>(null);
  const [areKeysOn, setAreKeysOn] = useKeySwitch();

  const tools: DockTool[] = [
    ...ownTools,
    { id: 'settings', name: 'Settings', icon: SlidersHorizontal, shortcut: 'S', isOn: view.side === 'settings', onPress: () => toggle('settings') },
    { id: 'focus', name: 'Focus', icon: Focus, shortcut: 'F', isOn: view.isFocused, onPress: toggleFocus },
    { id: 'goto', name: 'Go to', icon: Search, shortcut: '/', onPress: () => setDestinations(findDestinations()) },
  ];
  useWorkspaceKeys({
    actions: Object.fromEntries(tools.map(({ shortcut, onPress }) => [shortcut!.toLowerCase(), onPress])),
    onEscape: () => { if (!closeOwn?.()) back(); },
    isOn: areKeysOn,
  });

  return (
    <>
      <Dock tools={areKeysOn ? tools : tools.map((tool) => ({ ...tool, shortcut: undefined }))} />
      {destinations && (
        <GoTo destinations={destinations} onClose={() => setDestinations(null)} areKeysOn={areKeysOn} onKeysChange={setAreKeysOn} />
      )}
    </>
  );
}
