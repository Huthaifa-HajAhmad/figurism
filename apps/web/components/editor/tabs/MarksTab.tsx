import React from 'react';
import Link from 'next/link';
import { CHART_COLORS } from '@/components/charts/chart-frame';
import { USUAL_PATHWAYS } from '@/lib/charts/enrichment';
import { USUAL_GENES } from '@/lib/charts/oncoprint';
import { USUAL_OVERLAPS } from '@/lib/charts/overlaps';
import { DEFAULT_CANVAS_CONFIG, type CanvasData } from '@/components/charts/pedigree/types';
import { distinctColors } from '@/lib/color/distinct-colors';
import { scalePalette, scalePalettes, scaleSettings } from '@/lib/color/scale-palettes';
import type { NamedRole } from '@/lib/charts/groups';
import type { ErrorKind } from '@/lib/charts/statistics';
import type { EffectKind, FoldChangeKind } from '@/lib/figures/types';
import { hasColorScale, hasFeaturePoints, isComparison, isEmbedding, isEnrichment, isHeatmap, isLollipop, isOncoprint, isPedigree, isUpset } from '../chart-kind';
import { CheckboxField } from '../fields/CheckboxField';
import { ChoiceField } from '../fields/ChoiceField';
import { NumberField } from '../fields/NumberField';
import { LineWidthField } from '../fields/LineWidthField';
import { Panel, PanelHeader } from '../fields/Panel';
import { SliderField } from '../fields/SliderFields';
import { PalettePicker } from '../PalettePicker';
import { GroupList } from './GroupList';
import { HeatmapMarks } from './HeatmapMarks';
import { SingleValuesField } from './SingleValuesField';
import { LollipopMarks } from './LollipopMarks';
import type { StyleControlsProps } from './types';

/** One set of colors for all charts of a paper. */
export interface PaperColors {
  colors: string[];
  /** The figure on its page, where the colors of the paper can be changed. */
  name: string;
  address: string;
}

interface MarksTabProps extends StyleControlsProps {
  /** The drawing of a family tree file. It can bring its own settings. */
  canvasData?: CanvasData;
  /** The names in the figure that the user can order and colour. */
  roles?: NamedRole[];
  /** The number of values in the smallest group, when the chart shows only a summary of each group. */
  smallestGroup?: number | null;
  /** The column with the errors of a bar chart, when the table already holds them. */
  errorColumn?: string;
  /** True when a ROC curve is calculated from the scores of patients. */
  hasScores?: boolean;
  /** Undefined when the chart uses its own colors. */
  paperColors?: PaperColors;
}

function PedigreeMarks({ styles, updateStyles, canvasData }: MarksTabProps) {
  return (
    <>
      <SliderField
        label="NSGC Symbol Size"
        min={18}
        max={48}
        value={styles.symbolSize || DEFAULT_CANVAS_CONFIG.nodeSize}
        onChange={(symbolSize) => updateStyles({ symbolSize })}
      />
      <LineWidthField label="Line Thickness" max={4} styles={styles} updateStyles={updateStyles} />
      <CheckboxField
        label="Show Genotype Sub-labels"
        checked={styles.showGenotypes ?? canvasData?.settings?.config?.showGenotypes ?? true}
        onChange={(showGenotypes) => updateStyles({ showGenotypes })}
      />
      <CheckboxField
        label="Show Age & Phenotypes"
        checked={styles.showPhenotypes !== false}
        onChange={(showPhenotypes) => updateStyles({ showPhenotypes })}
      />
    </>
  );
}

const ERROR_BAR_OPTIONS = [
  { value: '', label: 'None' },
  { value: 'sd', label: 'Standard deviation (SD)' },
  { value: 'sem', label: 'Standard error of the mean (SEM)' },
  { value: 'ci95', label: '95% confidence interval (CI)' },
];

function BarMarks({ styles, updateStyles, errorColumn }: Omit<MarksTabProps, 'chartType'>) {
  return (
    <>
      <SliderField
        label="Bar Corner Radius"
        min={0}
        max={8}
        value={styles.barRadius ?? 3}
        onChange={(barRadius) => updateStyles({ barRadius })}
      />
      <ChoiceField
        id="error-bars"
        label={errorColumn ? `Meaning of "${errorColumn}"` : 'Error Bars'}
        value={styles.errorBars}
        options={errorColumn ? [{ value: '', label: 'Not stated' }, ...ERROR_BAR_OPTIONS.slice(1)] : ERROR_BAR_OPTIONS}
        hint={errorColumn
          ? 'The error bars come from this column. The figure states their meaning and the name of the column.'
          : 'Calculated from the rows of each bar. The figure states the kind of error and the number of values (n).'}
        onChange={(kind) => updateStyles({ errorBars: kind as ErrorKind | undefined })}
      />
    </>
  );
}

const EFFECT_KIND_OPTIONS = [
  { value: '', label: 'Automatic' },
  { value: 'ratio', label: 'Ratio (OR, HR, RR)' },
  { value: 'difference', label: 'Difference (beta, log OR)' },
];

function ForestMarks({ styles, updateStyles }: Omit<StyleControlsProps, 'chartType'>) {
  return (
    <ChoiceField
      id="effect-kind"
      label="Kind of Effect"
      value={styles.effectKind}
      options={EFFECT_KIND_OPTIONS}
      hint="The line for “no effect” is at 1 for ratios and at 0 for differences. Automatic reads values above 0 as ratios."
      onChange={(kind) => updateStyles({ effectKind: kind as EffectKind | undefined })}
    />
  );
}

const FOLD_CHANGE_OPTIONS = [
  { value: '', label: 'Automatic' },
  { value: 'log2', label: 'log2 values (1 = doubled)' },
  { value: 'log10', label: 'log10 values (1 = ten times)' },
  { value: 'ln', label: 'Natural logarithms, ln (0.69 = doubled)' },
  { value: 'ratio', label: 'Ratios (2 = doubled)' },
];

function VolcanoMarks({ styles, updateStyles }: Omit<StyleControlsProps, 'chartType'>) {
  return (
    <ChoiceField
      id="fold-change-kind"
      label="Fold Change Values"
      value={styles.foldChangeKind}
      options={FOLD_CHANGE_OPTIONS}
      hint="The figure always shows log2. Automatic decides from the column name and the values. The figure says so when it is not certain."
      onChange={(kind) => updateStyles({ foldChangeKind: kind as FoldChangeKind | undefined })}
    />
  );
}

function SurvivalMarks({ styles, updateStyles }: Omit<StyleControlsProps, 'chartType'>) {
  return (
    <>
      <CheckboxField
        label="Numbers at risk"
        checked={styles.showRiskTable !== false}
        onChange={(showRiskTable) => updateStyles({ showRiskTable })}
      />
      <CheckboxField
        label="Log-rank test"
        checked={Boolean(styles.showLogRank)}
        onChange={(showLogRank) => updateStyles({ showLogRank })}
      />
      <CheckboxField
        label="95% confidence band"
        checked={Boolean(styles.showConfidenceBand)}
        onChange={(showConfidenceBand) => updateStyles({ showConfidenceBand })}
      />
      <CheckboxField
        label="Median survival"
        checked={Boolean(styles.showMedianSurvival)}
        onChange={(showMedianSurvival) => updateStyles({ showMedianSurvival })}
      />
    </>
  );
}

function GeneralMarks({ chartType, styles, updateStyles, errorColumn, smallestGroup, hasScores }: MarksTabProps) {
  return (
    <>
      {hasFeaturePoints(chartType) && (
        <SliderField
          label="Point Radius"
          min={2}
          max={12}
          value={styles.pointRadius || 4}
          onChange={(pointRadius) => updateStyles({ pointRadius })}
        />
      )}
      {(hasFeaturePoints(chartType) || chartType === 'violin-plot') && (
        <SliderField
          label={chartType === 'violin-plot' ? 'Opacity' : 'Point Opacity (Alpha)'}
          unit="%"
          min={20}
          max={100}
          value={Math.round((styles.pointOpacity ?? 0.8) * 100)}
          onChange={(percent) => updateStyles({ pointOpacity: percent / 100 })}
        />
      )}
      {chartType === 'bar-chart' && <BarMarks styles={styles} updateStyles={updateStyles} errorColumn={errorColumn} />}
      {isComparison(chartType) && <SingleValuesField styles={styles} updateStyles={updateStyles} smallestGroup={smallestGroup} />}
      {isEmbedding(chartType) && (
        <CheckboxField label="Sample names" checked={Boolean(styles.showNames)} onChange={(showNames) => updateStyles({ showNames })} />
      )}
      {isEnrichment(chartType) && (
        <NumberField label="Pathways at most" value={styles.maxPathways ?? USUAL_PATHWAYS} onChange={(maxPathways) => updateStyles({ maxPathways })} />
      )}
      {isOncoprint(chartType) && (
        <NumberField label="Genes at most" value={styles.maxGenes ?? USUAL_GENES} onChange={(maxGenes) => updateStyles({ maxGenes })} />
      )}
      {isUpset(chartType) && (
        <NumberField label="Combinations at most" value={styles.maxOverlaps ?? USUAL_OVERLAPS} onChange={(maxOverlaps) => updateStyles({ maxOverlaps })} />
      )}
      {chartType === 'volcano-plot' && <VolcanoMarks styles={styles} updateStyles={updateStyles} />}
      {chartType === 'forest-plot' && <ForestMarks styles={styles} updateStyles={updateStyles} />}
      {chartType === 'kaplan-meier' && <SurvivalMarks styles={styles} updateStyles={updateStyles} />}
      {hasScores && (
        <CheckboxField
          label="Lower scores mean the event"
          checked={Boolean(styles.lowerScoreIsEvent)}
          onChange={(lowerScoreIsEvent) => updateStyles({ lowerScoreIsEvent })}
        />
      )}
      {['line-chart', 'kaplan-meier', 'roc-curve', 'forest-plot'].includes(chartType) && (
        <LineWidthField label="Line Width" max={5} styles={styles} updateStyles={updateStyles} />
      )}
    </>
  );
}

function MarkControls(props: MarksTabProps) {
  if (isPedigree(props.chartType)) return <PedigreeMarks {...props} />;
  if (isLollipop(props.chartType)) return <LollipopMarks {...props} />;
  if (isHeatmap(props.chartType)) return <HeatmapMarks {...props} />;
  return <GeneralMarks {...props} />;
}

function PaletteChoice({ chartType, styles, updateStyles, paperColors }: MarksTabProps) {
  if (isLollipop(chartType)) {
    return <p className="text-xs text-text-secondary">The colors show the kind of mutation, so they stay the same in every figure.</p>;
  }
  if (paperColors) {
    return (
      <p className="text-xs text-text-secondary">
        All charts of this paper have the same colors. Change them on the page of{' '}
        <Link href={paperColors.address} className="font-semibold text-accent underline">{paperColors.name}</Link>.
      </p>
    );
  }
  const scale = hasColorScale(chartType) && scaleSettings(chartType, styles);
  return (
    <PalettePicker
      {...(scale && { palettes: scalePalettes(scale) })}
      selectedId={scale ? scalePalette(scale).id : styles.paletteId}
      onSelect={(paletteId, colors) => updateStyles({ paletteId, colors })}
    />
  );
}

export function MarksTab({ roles = [], ...props }: MarksTabProps) {
  const { styles, updateStyles } = props;
  const colors = props.paperColors?.colors ?? styles.colors;
  const groupCount = roles.find((role) => role.hasColors)?.names.length ?? 0;
  const sharesColors = groupCount > distinctColors(colors?.length ? colors : CHART_COLORS).length;
  return (
    <div className="space-y-5">
      <Panel>
        <PanelHeader title="Color Palette" />
        <PaletteChoice {...props} />
        {sharesColors && (
          <p role="status" className="text-xs text-text-secondary">
            There are {groupCount} groups, more than there are clearly different colors. Some groups share a color.
          </p>
        )}
      </Panel>
      {roles.map((role) => <GroupList key={role.slot} role={role} styles={{ ...styles, colors }} updateStyles={updateStyles} />)}
      <Panel>
        <PanelHeader title="Geometry Refinement" />
        <MarkControls {...props} />
      </Panel>
    </div>
  );
}
