import React from 'react';
import { CustomSelect } from '@/components/ui/CustomSelect';
import type { ClusterDistance, ClusterLinkage } from '@/lib/charts/clustering';
import { CheckboxField } from '../fields/CheckboxField';
import { NumberField } from '../fields/NumberField';
import type { StyleControlsProps } from './types';

const DISTANCES = [
  { value: 'euclidean', label: 'Euclidean (similar values)' },
  { value: 'correlation', label: '1 − correlation (similar pattern)' },
];

const LINKAGES = [
  { value: 'average', label: 'Average of all pairs' },
  { value: 'complete', label: 'Complete (furthest pair)' },
];

type Props = Omit<StyleControlsProps, 'chartType'>;

function ClusterMethod({ styles, updateStyles }: Props) {
  return (
    <>
      <div>
        <label htmlFor="cluster-distance" className="text-xs font-medium text-gray-600 block mb-1">Distance</label>
        <CustomSelect
          id="cluster-distance"
          size="sm"
          value={styles.clusterDistance ?? 'euclidean'}
          options={DISTANCES}
          onChange={(distance) => updateStyles({ clusterDistance: distance as ClusterDistance })}
        />
      </div>
      <div>
        <label htmlFor="cluster-linkage" className="text-xs font-medium text-gray-600 block mb-1">Linkage</label>
        <CustomSelect
          id="cluster-linkage"
          size="sm"
          value={styles.clusterLinkage ?? 'average'}
          options={LINKAGES}
          onChange={(linkage) => updateStyles({ clusterLinkage: linkage as ClusterLinkage })}
        />
      </div>
    </>
  );
}

/** Grouping and colours of a heatmap. */
export function HeatmapMarks({ styles, updateStyles }: Props) {
  return (
    <>
      <CheckboxField
        label="Group similar rows"
        checked={Boolean(styles.clusterRows)}
        onChange={(clusterRows) => updateStyles({ clusterRows })}
      />
      <CheckboxField
        label="Group similar columns"
        checked={Boolean(styles.clusterColumns)}
        onChange={(clusterColumns) => updateStyles({ clusterColumns })}
      />
      {(styles.clusterRows || styles.clusterColumns) && <ClusterMethod styles={styles} updateStyles={updateStyles} />}
      <CheckboxField
        label="Colors with a middle point"
        checked={styles.colorMidpoint !== undefined}
        onChange={(isOn) => updateStyles({ colorMidpoint: isOn ? 0 : undefined })}
      />
      {styles.colorMidpoint !== undefined && (
        <NumberField label="Middle value" value={styles.colorMidpoint} onChange={(colorMidpoint) => updateStyles({ colorMidpoint })} />
      )}
    </>
  );
}
