import React from 'react';
import { ChoiceGroup } from '@/components/ui/ChoiceGroup';
import { LABEL_CLASS } from '@/components/ui/field';
import { isUpset } from '@/lib/charts/chart-kind';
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
    <div className="grid grid-cols-2 gap-3">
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
const TICK_ROTATIONS = [0, -35, -45, -90].map((degrees) => ({ value: degrees, label: degrees === 0 ? 'Auto' : `${degrees}°` }));

function TickRotation({ value, onChange }: { value: number; onChange: (degrees: number) => void }) {
  return (
    <div>
      <span className={LABEL_CLASS}>X Tick Rotation</span>
      <ChoiceGroup label="X Tick Rotation" options={TICK_ROTATIONS} value={value} onChange={onChange} />
    </div>
  );
}

export function XAxisPanel({ chartType, styles, updateStyles }: StyleControlsProps) {
  return (
    <Panel>
      <PanelHeader title="X Axis">Horizontal</PanelHeader>
      <TextField
        label="Custom Title"
        name="xAxisTitle"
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
      {/* Dots stand below the bars of an UpSet plot, and no texts. */}
      {!isUpset(chartType) && (
        <>
          <TickRotation value={styles.xTickRotation ?? 0} onChange={(xTickRotation) => updateStyles({ xTickRotation })} />
          <TickFields axis="x" styles={styles} updateStyles={updateStyles} />
        </>
      )}
      <AxisRange axis="x" chartType={chartType} styles={styles} updateStyles={updateStyles} />
    </Panel>
  );
}

export function YAxisPanel({ chartType, styles, updateStyles }: StyleControlsProps) {
  return (
    <Panel>
      <PanelHeader title="Y Axis">Vertical</PanelHeader>
      <TextField
        label="Custom Title"
        name="yAxisTitle"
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
      <TickFields axis="y" styles={styles} updateStyles={updateStyles} />
      <AxisRange axis="y" chartType={chartType} styles={styles} updateStyles={updateStyles} />
    </Panel>
  );
}
