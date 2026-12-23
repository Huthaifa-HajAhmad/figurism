import React from 'react';
import { ColorField } from '../fields/ColorFields';
import { Panel, PanelHeader } from '../fields/Panel';
import { CompactSliderField } from '../fields/SliderFields';
import { TextField } from '../fields/TextField';
import type { StyleControlsProps } from './types';

type AxisPanelProps = Pick<StyleControlsProps, 'styles' | 'updateStyles'>;

const TICK_ROTATIONS = [0, -35, -45, -90];

function TickRotation({ value, onChange }: { value: number; onChange: (degrees: number) => void }) {
  return (
    <div className="pt-2 border-t border-gray-200/60">
      <span className="text-xs font-medium text-gray-700 block mb-1.5">X Tick Rotation</span>
      <div role="group" aria-label="X Tick Rotation" className="grid grid-cols-4 gap-1">
        {TICK_ROTATIONS.map((degrees) => (
          <button
            key={degrees}
            aria-pressed={value === degrees}
            onClick={() => onChange(degrees)}
            className={`py-1 text-xs rounded border transition-colors ${
              value === degrees
                ? 'bg-[#0D7377] text-white border-[#0D7377]'
                : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'
            }`}
          >
            {`${degrees}°`}
          </button>
        ))}
      </div>
    </div>
  );
}

export function XAxisPanel({ styles, updateStyles }: AxisPanelProps) {
  return (
    <Panel>
      <PanelHeader title="X Axis" note="Horizontal" />
      <TextField
        label="Custom Title"
        value={styles.xAxisTitle || ''}
        placeholder="e.g. Log2 Fold Change"
        onChange={(xAxisTitle) => updateStyles({ xAxisTitle })}
      />
      <div className="grid grid-cols-2 gap-2">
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
      <div className="grid grid-cols-2 gap-2 pt-1">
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
      <PanelHeader title="Y Axis" note="Vertical" />
      <TextField
        label="Custom Title"
        value={styles.yAxisTitle || ''}
        placeholder="e.g. -Log10 P-Value"
        onChange={(yAxisTitle) => updateStyles({ yAxisTitle })}
      />
      <div className="grid grid-cols-2 gap-2">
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
      <div className="grid grid-cols-2 gap-2 pt-2 border-t border-gray-200/60">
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
