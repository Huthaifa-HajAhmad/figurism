import React, { useId } from 'react';
import { CustomSelect } from '@/components/ui/CustomSelect';
import { LABEL_CLASS } from '@/components/ui/field';
import type { EditorStyles } from '@/lib/figures/types';
import { CheckboxField } from '../../fields/CheckboxField';
import { ColorInput } from '../../fields/ColorFields';
import { Panel } from '../../fields/Panel';
import type { StyleControlsProps } from '../types';

const DASH_STYLES = [
  { value: 'dashed', label: 'Dashed' },
  { value: 'solid', label: 'Solid' },
];

export function GridPanel({ styles, updateStyles }: Pick<StyleControlsProps, 'styles' | 'updateStyles'>) {
  const dashStyleId = useId();
  const showGrid = styles.showGrid !== false;
  return (
    <Panel>
      <CheckboxField label="Show Gridlines" textClassName="text-sm font-semibold" checked={showGrid} onChange={(checked) => updateStyles({ showGrid: checked })} />
      {showGrid && (
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor={dashStyleId} className={LABEL_CLASS}>Dash Style</label>
            <CustomSelect
              id={dashStyleId}
              size="sm"
              value={styles.gridStyle || 'dashed'}
              onChange={(gridStyle) => updateStyles({ gridStyle: gridStyle as EditorStyles['gridStyle'] })}
              options={DASH_STYLES}
            />
          </div>
          <div>
            <span className="block mb-1 text-xs font-medium">Grid Color</span>
            <ColorInput label="Grid Color" value={styles.gridColor || '#e5e7eb'} onChange={(gridColor) => updateStyles({ gridColor })} />
          </div>
        </div>
      )}
    </Panel>
  );
}
