import React from 'react';
import { ColorField } from '../fields/ColorFields';
import { Panel, PanelHeader } from '../fields/Panel';
import { CompactSliderField } from '../fields/SliderFields';
import { TextField } from '../fields/TextField';
import { AxisRange } from './AxisRange';
import type { StyleControlsProps } from './types';

type AxisPanelProps = Pick<StyleControlsProps, 'styles' | 'updateStyles'>;

const TICK_FIELDS = {
  x: { size: 'xTickFontSize', color: 'xTickColor' },
  y: { size: 'yTickFontSize', color: 'yTickColor' },
} as const;

/** The size and colour of the texts along an axis. */
export function TickFields({ axis, name = 'Tick', styles, updateStyles }: AxisPanelProps & { axis: 'x' | 'y'; name?: string }) {
  const { size, color } = TICK_FIELDS[axis];
  return (
    <div className="grid grid-cols-2 gap-2 pt-2 border-t border-gray-200/60">
      <CompactSliderField
        label={`${name} Size`}
        min={8}
        max={16}
        value={styles[size] || 11}
        onChange={(value) => updateStyles({ [size]: value })}
      />
      <ColorField
        label={`${name} Color`}
        value={styles[color] || '#4B5563'}
        onChange={(value) => updateStyles({ [color]: value })}
      />
    </div>
  );
}

/** 0 means automatic: the texts are horizontal, and charts with names tilt them when they do not fit. */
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
            {degrees === 0 ? 'Auto' : `${degrees}°`}
          </button>
        ))}
      </div>
    </div>
  );
}

export function XAxisPanel({ chartType, styles, updateStyles }: StyleControlsProps) {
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
      <TickFields axis="x" styles={styles} updateStyles={updateStyles} />
      <AxisRange axis="x" chartType={chartType} styles={styles} updateStyles={updateStyles} />
    </Panel>
  );
}

export function YAxisPanel({ chartType, styles, updateStyles }: StyleControlsProps) {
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
      <TickFields axis="y" styles={styles} updateStyles={updateStyles} />
      <AxisRange axis="y" chartType={chartType} styles={styles} updateStyles={updateStyles} />
    </Panel>
  );
}
