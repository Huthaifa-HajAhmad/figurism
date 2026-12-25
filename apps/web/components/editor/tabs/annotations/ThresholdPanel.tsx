import React, { useId } from 'react';
import { INPUT_CLASS, LABEL_CLASS } from '@/components/ui/field';
import { hasUsualCutoffs, hasXCutoff } from '@/lib/charts/chart-kind';
import { CheckboxField } from '../../fields/CheckboxField';
import { ColorInput } from '../../fields/ColorFields';
import { Panel } from '../../fields/Panel';
import type { StyleControlsProps } from '../types';

interface CutoffFieldProps {
  label: string;
  value?: number;
  /** What an empty field means. */
  placeholder: string;
  onChange: (value?: number) => void;
}

function CutoffField({ label, value, placeholder, onChange }: CutoffFieldProps) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className={LABEL_CLASS}>{label}</label>
      <input
        id={id}
        type="number"
        step="0.1"
        value={value ?? ''}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value === '' ? undefined : Number(e.target.value))}
        className={INPUT_CLASS}
      />
    </div>
  );
}

export function ThresholdPanel({ chartType, styles, updateStyles }: StyleControlsProps) {
  const isUsual = hasUsualCutoffs(chartType);
  const showThresholds = styles.showThresholds ?? isUsual;
  const placeholder = isUsual ? 'Standard for this chart' : 'No line';

  return (
    <Panel>
      <CheckboxField
        label="Cutoff & Threshold Lines"
        textClassName="text-sm font-semibold"
        checked={showThresholds}
        onChange={(checked) => updateStyles({ showThresholds: checked })}
      />
      {showThresholds && (
        <div className="space-y-3">
          <CutoffField
            label={isUsual ? 'Y Cutoff (on the scale of the axis, e.g. 1.3 for p = 0.05)' : 'Y Cutoff (on the scale of the axis)'}
            placeholder={placeholder}
            value={styles.thresholdY}
            onChange={(thresholdY) => updateStyles({ thresholdY })}
          />
          {hasXCutoff(chartType) && (
            <CutoffField
              label={isUsual ? 'X Cutoff (e.g. ±1.0 for 2-Fold Change)' : 'X Cutoff (on the scale of the axis)'}
              value={styles.thresholdX}
              placeholder={placeholder}
              onChange={(thresholdX) => updateStyles({ thresholdX })}
            />
          )}
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium">Threshold Line Color</span>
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
