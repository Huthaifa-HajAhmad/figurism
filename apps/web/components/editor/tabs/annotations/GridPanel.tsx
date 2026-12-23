import React, { useId } from 'react';
import type { EditorStyles } from '@/lib/figures/types';
import { CheckboxField } from '../../fields/CheckboxField';
import { ColorInput } from '../../fields/ColorFields';
import { Panel } from '../../fields/Panel';
import type { StyleControlsProps } from '../types';

export function GridPanel({ styles, updateStyles }: Pick<StyleControlsProps, 'styles' | 'updateStyles'>) {
  const dashStyleId = useId();
  const showGrid = styles.showGrid !== false;
  return (
    <Panel>
      <CheckboxField label="Show Gridlines" checked={showGrid} onChange={(checked) => updateStyles({ showGrid: checked })} />
      {showGrid && (
        <div className="grid grid-cols-2 gap-2 pt-2 border-t border-gray-200/60">
          <div>
            <label htmlFor={dashStyleId} className="text-[11px] text-gray-600 block mb-1">Dash Style</label>
            <select
              id={dashStyleId}
              value={styles.gridStyle || 'dashed'}
              onChange={(e) => updateStyles({ gridStyle: e.target.value as EditorStyles['gridStyle'] })}
              className="w-full bg-white border border-gray-200 rounded px-2 py-1 text-xs"
            >
              <option value="dashed">Dashed</option>
              <option value="solid">Solid</option>
            </select>
          </div>
          <div>
            <span className="text-[11px] text-gray-600 block mb-1">Grid Color</span>
            <ColorInput label="Grid Color" value={styles.gridColor || '#e5e7eb'} onChange={(gridColor) => updateStyles({ gridColor })} />
          </div>
        </div>
      )}
    </Panel>
  );
}
