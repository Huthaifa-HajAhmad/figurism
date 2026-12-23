import React, { useId } from 'react';
import { CheckboxField } from '../../fields/CheckboxField';
import { ColorInput } from '../../fields/ColorFields';
import { Panel } from '../../fields/Panel';
import type { StyleControlsProps } from '../types';

interface CutoffFieldProps {
  label: string;
  value?: number;
  onChange: (value?: number) => void;
}

/** An empty field means: use the usual limit of this chart. */
function CutoffField({ label, value, onChange }: CutoffFieldProps) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="text-[11px] text-gray-600 block mb-1">{label}</label>
      <input
        id={id}
        type="number"
        step="0.1"
        value={value ?? ''}
        placeholder="Standard for this chart"
        onChange={(e) => onChange(e.target.value === '' ? undefined : Number(e.target.value))}
        className="w-full bg-white border border-gray-200 rounded-lg px-2.5 py-1 text-xs"
      />
    </div>
  );
}

export function ThresholdPanel({ chartType, styles, updateStyles }: StyleControlsProps) {
  // These two charts show their usual limits until the user switches them off.
  const showThresholds = styles.showThresholds ?? ['volcano-plot', 'manhattan-plot'].includes(chartType);

  return (
    <Panel>
      <CheckboxField
        label="Cutoff & Threshold Lines"
        textClassName="font-bold text-gray-800 uppercase tracking-wide"
        checked={showThresholds}
        onChange={(checked) => updateStyles({ showThresholds: checked })}
      />
      {showThresholds && (
        <div className="space-y-3 pt-2 border-t border-gray-200/60">
          <CutoffField
            label="Y Cutoff (on the scale of the axis, e.g. 1.3 for p = 0.05)"
            value={styles.thresholdY}
            onChange={(thresholdY) => updateStyles({ thresholdY })}
          />
          <CutoffField
            label="X Cutoff (e.g. ±1.0 for 2-Fold Change)"
            value={styles.thresholdX}
            onChange={(thresholdX) => updateStyles({ thresholdX })}
          />
          <div className="flex items-center justify-between">
            <span className="text-[11px] text-gray-600">Threshold Line Color</span>
            <ColorInput
              label="Threshold Line Color"
              value={styles.thresholdColor || '#EF4444'}
              onChange={(thresholdColor) => updateStyles({ thresholdColor })}
            />
          </div>
        </div>
      )}
    </Panel>
  );
}
