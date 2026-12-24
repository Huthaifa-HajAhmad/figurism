import React from 'react';
import { ArrowDown, ArrowUp } from 'lucide-react';
import { groupColor } from '@/components/charts/chart-frame';
import type { NamedRole } from '@/lib/charts/groups';
import { orderNames } from '@/lib/charts/name-order';
import { ColorInput } from '../fields/ColorFields';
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
    <button {...button} aria-label={label} title={label} className="p-1 rounded text-gray-600 hover:bg-gray-100 disabled:opacity-30">
      <Icon className="w-3.5 h-3.5" />
    </button>
  );
}

/** The names of one role of the chart, in the order of the figure. The user can move them, and give each its own colour. */
export function GroupList({ role: { slot, column, names, hasColors }, styles, updateStyles }: GroupListProps) {
  const ordered = orderNames(names, styles.nameOrder?.[slot]);
  const colorOf = groupColor(styles);
  const setOrder = (order: string[] | undefined) => updateStyles({ nameOrder: { ...styles.nameOrder, [slot]: order ?? [] } });
  const hasOwnColor = hasColors && names.some((name) => styles.ownColors?.[name]);
  return (
    <section className="space-y-2 pt-3 border-t border-gray-100" aria-label={`Order of ${column}`}>
      <span className="text-xs font-semibold uppercase tracking-wider text-gray-600 block">Order of “{column}”</span>
      <ul className="max-h-56 overflow-y-auto space-y-1">
        {ordered.map((name, index) => (
          <li key={name} className="flex items-center gap-2 text-xs text-gray-700">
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
        {Boolean(styles.nameOrder?.[slot]?.length) && <button onClick={() => setOrder(undefined)} className="underline text-gray-600">Order of the table</button>}
        {hasOwnColor && <button onClick={() => updateStyles({ ownColors: undefined })} className="underline text-gray-600">Colors of the palette</button>}
      </div>
    </section>
  );
}
