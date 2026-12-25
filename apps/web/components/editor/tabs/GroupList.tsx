import React from 'react';
import { ArrowDown, ArrowUp } from 'lucide-react';
import { groupColor } from '@/components/charts/chart-frame';
import { orderSuggestionId } from '@/components/fixes/setting-suggestions';
import type { NamedRole } from '@/lib/charts/groups';
import { entryOf, orderNames } from '@/lib/charts/name-order';
import { ColorInput } from '../fields/ColorFields';
import { Panel, PanelHeader } from '../fields/Panel';
import type { StyleControlsProps } from './types';

interface GroupListProps extends Pick<StyleControlsProps, 'styles' | 'updateStyles'> {
  role: NamedRole;
}

function move(names: string[], from: number, to: number): string[] {
  const moved = [...names];
  [moved[from], moved[to]] = [moved[to], moved[from]];
  return moved;
}

function MoveButton({ label, icon: Icon, ...button }: { label: string; icon: typeof ArrowUp; disabled: boolean; onClick: () => void }) {
  return (
    <button {...button} aria-label={label} title={label} className="p-1 rounded text-text-secondary hover:bg-surface disabled:opacity-30">
      <Icon className="w-3.5 h-3.5" />
    </button>
  );
}

/** The names of one role of the chart, in the order of the figure. The user can move them, and give each its own colour. */
export function GroupList({ role: { slot, column, names, hasColors }, styles, updateStyles }: GroupListProps) {
  const ordered = orderNames(names, styles.nameOrder?.[slot]);
  const colorOf = groupColor(styles);
  const setOrder = (order: string[]) => updateStyles({ nameOrder: { ...styles.nameOrder, [slot]: order } });
  // The user wants this order, so the app does not suggest another one.
  const useTableOrder = () => updateStyles({
    nameOrder: { ...styles.nameOrder, [slot]: [] },
    dismissedSuggestions: [...(styles.dismissedSuggestions ?? []), orderSuggestionId(slot, column)],
  });
  const hasOwnColor = hasColors && names.some((name) => entryOf(styles.ownColors, name));
  return (
    <Panel>
      <PanelHeader title={`Order of “${column}”`} />
      <ul className="max-h-56 overflow-y-auto space-y-1">
        {ordered.map((name, index) => (
          <li key={name} className="flex items-center gap-2 text-xs">
            {hasColors && (
              <ColorInput
                label={`Color of ${name}`}
                value={colorOf(name, index)}
                onChange={(color) => updateStyles({ ownColors: { ...styles.ownColors, [name]: color } })}
              />
            )}
            <span className="flex-1 truncate" title={name}>{name}</span>
            <MoveButton label={`Move ${name} up`} icon={ArrowUp} disabled={index === 0} onClick={() => setOrder(move(ordered, index, index - 1))} />
            <MoveButton label={`Move ${name} down`} icon={ArrowDown} disabled={index === ordered.length - 1} onClick={() => setOrder(move(ordered, index, index + 1))} />
          </li>
        ))}
      </ul>
      <div className="flex gap-4 text-xs">
        {Boolean(styles.nameOrder?.[slot]?.length) && <button onClick={useTableOrder} className="underline text-text-secondary">Order of the table</button>}
        {hasOwnColor && <button onClick={() => updateStyles({ ownColors: undefined })} className="underline text-text-secondary">Colors of the palette</button>}
      </div>
    </Panel>
  );
}
