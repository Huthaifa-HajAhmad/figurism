import React from 'react';
import { ChoiceGroup } from '@/components/ui/ChoiceGroup';
import { LABEL_CLASS } from '@/components/ui/field';
import { ColorField } from '../fields/ColorFields';
import { Panel, PanelHeader } from '../fields/Panel';
import { CompactSliderField } from '../fields/SliderFields';
import { TextField } from '../fields/TextField';
import type { StyleControlsProps } from './types';

type AxisPanelProps = Pick<StyleControlsProps, 'styles' | 'updateStyles'>;

const TICK_ROTATIONS = [0, -35, -45, -90].map((degrees) => ({ value: degrees, label: `${degrees}°` }));

function TickRotation({ value, onChange }: { value: number; onChange: (degrees: number) => void }) {
  return (
    <div>
      <span className={LABEL_CLASS}>X Tick Rotation</span>
      <ChoiceGroup label="X Tick Rotation" options={TICK_ROTATIONS} value={value} onChange={onChange} />
    </div>
  );
}

export function XAxisPanel({ styles, updateStyles }: AxisPanelProps) {
  return (
    <Panel>
      <PanelHeader title="X Axis">Horizontal</PanelHeader>
      <TextField
        label="Custom Title"
        value={styles.xAxisTitle || ''}
        placeholder="e.g. Log2 Fold Change"
        onChange={(xAxisTitle) => updateStyles({ xAxisTitle })}
      />
      <div className="grid grid-cols-2 gap-3">
        <CompactSliderField
          label="Label Size"
          min={10}
          max={20}
          value={styles.xAxisFontSize || 12}
          onChange={(xAxisFontSize) => updateStyles({ xAxisFontSize })}
        />
        <ColorField
          label="Label Color"
          value={styles.xAxisColor || '#374151'}
          onChange={(xAxisColor) => updateStyles({ xAxisColor })}
        />
      </div>
      <TickRotation value={styles.xTickRotation ?? 0} onChange={(xTickRotation) => updateStyles({ xTickRotation })} />
      <div className="grid grid-cols-2 gap-3">
        <CompactSliderField
          label="Tick Size"
          min={8}
          max={16}
          value={styles.xTickFontSize || 11}
          onChange={(xTickFontSize) => updateStyles({ xTickFontSize })}
        />
        <ColorField
          label="Tick Color"
          value={styles.xTickColor || '#4B5563'}
          onChange={(xTickColor) => updateStyles({ xTickColor })}
        />
      </div>
    </Panel>
  );
}

export function YAxisPanel({ styles, updateStyles }: AxisPanelProps) {
  return (
    <Panel>
      <PanelHeader title="Y Axis">Vertical</PanelHeader>
      <TextField
        label="Custom Title"
        value={styles.yAxisTitle || ''}
        placeholder="e.g. -Log10 P-Value"
        onChange={(yAxisTitle) => updateStyles({ yAxisTitle })}
      />
      <div className="grid grid-cols-2 gap-3">
        <CompactSliderField
          label="Label Size"
          min={10}
          max={20}
          value={styles.yAxisFontSize || 12}
          onChange={(yAxisFontSize) => updateStyles({ yAxisFontSize })}
        />
        <ColorField
          label="Label Color"
          value={styles.yAxisColor || '#374151'}
          onChange={(yAxisColor) => updateStyles({ yAxisColor })}
        />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <CompactSliderField
          label="Tick Size"
          min={8}
          max={16}
          value={styles.yTickFontSize || 11}
          onChange={(yTickFontSize) => updateStyles({ yTickFontSize })}
        />
        <ColorField
          label="Tick Color"
          value={styles.yTickColor || '#4B5563'}
          onChange={(yTickColor) => updateStyles({ yTickColor })}
        />
      </div>
    </Panel>
  );
}
