import React from 'react';
import type { EditorStyles } from '@/lib/figures/types';
import { canUseLogScale, hasAxisLimits } from '../chart-kind';
import { CheckboxField } from '../fields/CheckboxField';
import { OptionalNumberField } from '../fields/OptionalNumberField';
import type { StyleControlsProps } from './types';

const SETTINGS = {
  x: { min: 'xMin', max: 'xMax', scale: 'xScale' },
  y: { min: 'yMin', max: 'yMax', scale: 'yScale' },
} as const satisfies Record<string, Record<string, keyof EditorStyles>>;

/** The ends and the scale of a number axis. */
export function AxisRange({ axis, chartType, styles, updateStyles }: StyleControlsProps & { axis: 'x' | 'y' }) {
  if (!hasAxisLimits(chartType, axis)) return null;
  const { min, max, scale } = SETTINGS[axis];
  const name = axis.toUpperCase();
  return (
    <div className="space-y-2 pt-2 border-t border-gray-200/60">
      <div className="grid grid-cols-2 gap-2">
        <OptionalNumberField label={`Lowest ${name} Value`} value={styles[min]} onChange={(value) => updateStyles({ [min]: value })} />
        <OptionalNumberField label={`Highest ${name} Value`} value={styles[max]} onChange={(value) => updateStyles({ [max]: value })} />
      </div>
      {canUseLogScale(chartType, axis) && (
        <CheckboxField
          label={`Log Scale (${name})`}
          checked={styles[scale] === 'log'}
          onChange={(isLog) => updateStyles({ [scale]: isLog ? 'log' : undefined })}
        />
      )}
    </div>
  );
}
