import React from 'react';
import type { StyleControlsProps } from '../tabs/types';
import { SliderField } from './SliderFields';

export function LineWidthField({ label, max, styles, updateStyles }: Omit<StyleControlsProps, 'chartType'> & { label: string; max: number }) {
  return (
    <SliderField
      label={label}
      min={1}
      max={max}
      value={styles.lineWidth || 2}
      onChange={(lineWidth) => updateStyles({ lineWidth })}
    />
  );
}
