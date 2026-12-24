import React from 'react';
import { isForest, isHeatmap, isLollipop, isPedigree, isRadar } from '../chart-kind';
import { CheckboxField } from '../fields/CheckboxField';
import { Panel, PanelHeader } from '../fields/Panel';
import { CompactSliderField } from '../fields/SliderFields';
import { TextField } from '../fields/TextField';
import { TickFields, XAxisPanel, YAxisPanel } from './AxisPanels';
import type { StyleControlsProps } from './types';

type AxisControlsProps = Omit<StyleControlsProps, 'chartType'>;

function PedigreeStructure({ styles, updateStyles }: AxisControlsProps) {
  return (
    <Panel>
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold text-gray-800 uppercase tracking-wide">Family Lineage Tiers</span>
        <span className="text-[10px] text-[#0D7377] font-semibold bg-[#0D7377]/10 px-2 py-0.5 rounded">NSGC Standard</span>
      </div>
      <div className="space-y-2 pt-1 text-xs text-gray-600">
        <p className="text-[11px] leading-relaxed">
          Topological generational depth clusters individuals by generation (<span className="font-serif font-bold text-gray-800">I, II, III</span>) with marriage and sibling drop lines.
        </p>
      </div>
      <div className="pt-2 border-t border-gray-200/60 space-y-2.5">
        <CheckboxField
          label="Show NSGC Symbol Legend"
          checked={styles.showLegend !== false}
          onChange={(showLegend) => updateStyles({ showLegend })}
        />
      </div>
    </Panel>
  );
}

function HeatmapLabels({ styles, updateStyles }: AxisControlsProps) {
  return (
    <Panel>
      <PanelHeader title="Matrix Labels" note="2D Matrix" />
      <div className="grid grid-cols-2 gap-2">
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
      <PanelHeader title="Protein Track & Y-Axis" note="Residues" />
      <TextField
        label="Y-Axis Title"
        value={styles.yAxisTitle || ''}
        placeholder="e.g. Number of patients"
        onChange={(yAxisTitle) => updateStyles({ yAxisTitle })}
      />
      <div className="grid grid-cols-2 gap-2 pt-1">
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

/** A radar chart has an axis for each metric, so there are no titles for x and y. */
function RadarAxes(controls: AxisControlsProps) {
  return (
    <Panel>
      <PanelHeader title="Metrics & Scale" note="Radar" />
      <TickFields axis="x" name="Metric Name" {...controls} />
      <TickFields axis="y" name="Scale Number" {...controls} />
    </Panel>
  );
}

/** The y axis of a forest plot is the list of studies. */
function ForestAxes(controls: StyleControlsProps) {
  return (
    <>
      <XAxisPanel {...controls} />
      <Panel>
        <PanelHeader title="Studies" note="Vertical" />
        <TickFields axis="y" name="Study Text" {...controls} />
      </Panel>
    </>
  );
}

function AxisControls({ chartType, ...controls }: StyleControlsProps) {
  if (isPedigree(chartType)) return <PedigreeStructure {...controls} />;
  if (isHeatmap(chartType)) return <HeatmapLabels {...controls} />;
  if (isLollipop(chartType)) return <LollipopAxis {...controls} />;
  if (isRadar(chartType)) return <RadarAxes {...controls} />;
  if (isForest(chartType)) return <ForestAxes chartType={chartType} {...controls} />;
  return (
    <>
      <XAxisPanel chartType={chartType} {...controls} />
      <YAxisPanel chartType={chartType} {...controls} />
    </>
  );
}

export function AxesTab(props: StyleControlsProps) {
  return (
    <div className="space-y-6">
      <AxisControls {...props} />
    </div>
  );
}
