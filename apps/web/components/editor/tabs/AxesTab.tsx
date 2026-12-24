import React from 'react';
import { isHeatmap, isLollipop, isPedigree } from '../chart-kind';
import { CheckboxField } from '../fields/CheckboxField';
import { Panel, PanelHeader } from '../fields/Panel';
import { CompactSliderField } from '../fields/SliderFields';
import { TextField } from '../fields/TextField';
import { XAxisPanel, YAxisPanel } from './AxisPanels';
import type { StyleControlsProps } from './types';

type AxisControlsProps = Omit<StyleControlsProps, 'chartType'>;

function PedigreeStructure({ styles, updateStyles }: AxisControlsProps) {
  return (
    <Panel>
      <PanelHeader title="Family Lineage Tiers">NSGC Standard</PanelHeader>
      <p className="text-xs text-text-secondary">
        Topological generational depth clusters individuals by generation (I, II, III) with marriage and sibling drop lines.
      </p>
      <CheckboxField
        label="Show NSGC Symbol Legend"
        checked={styles.showLegend !== false}
        onChange={(showLegend) => updateStyles({ showLegend })}
      />
    </Panel>
  );
}

function HeatmapLabels({ styles, updateStyles }: AxisControlsProps) {
  return (
    <Panel>
      <PanelHeader title="Matrix Labels">2D Matrix</PanelHeader>
      <div className="grid grid-cols-2 gap-3">
        <CompactSliderField
          label="X Label Size"
          min={8}
          max={16}
          value={styles.xTickFontSize || 11}
          onChange={(xTickFontSize) => updateStyles({ xTickFontSize })}
        />
        <CompactSliderField
          label="Y Label Size"
          min={8}
          max={16}
          value={styles.yTickFontSize || 11}
          onChange={(yTickFontSize) => updateStyles({ yTickFontSize })}
        />
      </div>
    </Panel>
  );
}

function LollipopAxis({ styles, updateStyles }: AxisControlsProps) {
  return (
    <Panel>
      <PanelHeader title="Protein Track & Y-Axis">Residues</PanelHeader>
      <TextField
        label="Y-Axis Title"
        value={styles.yAxisTitle || ''}
        placeholder="e.g. Number of patients"
        onChange={(yAxisTitle) => updateStyles({ yAxisTitle })}
      />
      <div className="grid grid-cols-2 gap-3">
        <CompactSliderField
          label="Y Tick Size"
          min={8}
          max={16}
          value={styles.yTickFontSize || 11}
          onChange={(yTickFontSize) => updateStyles({ yTickFontSize })}
        />
      </div>
    </Panel>
  );
}

function AxisControls({ chartType, ...controls }: StyleControlsProps) {
  if (isPedigree(chartType)) return <PedigreeStructure {...controls} />;
  if (isHeatmap(chartType)) return <HeatmapLabels {...controls} />;
  if (isLollipop(chartType)) return <LollipopAxis {...controls} />;
  return (
    <>
      <XAxisPanel {...controls} />
      <YAxisPanel {...controls} />
    </>
  );
}

export function AxesTab(props: StyleControlsProps) {
  return (
    <div className="space-y-5">
      <AxisControls {...props} />
    </div>
  );
}
