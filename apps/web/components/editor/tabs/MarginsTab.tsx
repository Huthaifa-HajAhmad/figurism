import React from 'react';
import { Maximize2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { isEnrichment, isForest, isOncoprint, isPedigree, isRadar } from '../chart-kind';
import { Panel, PanelHeader } from '../fields/Panel';
import { SliderField } from '../fields/SliderFields';
import { autoFitMargins } from '../margin-presets';
import type { StyleControlsProps } from './types';

export function MarginsTab({ chartType, styles, updateStyles }: StyleControlsProps) {
  if (isPedigree(chartType)) {
    return <p className="text-xs text-text-secondary">A family tree always fits the whole figure, so it has no margins to set.</p>;
  }
  return (
    <div className="space-y-5">
      <Button variant="primary" className="w-full" onClick={() => updateStyles(autoFitMargins(chartType))}>
        <Maximize2 className="w-4 h-4" />
        Auto-Fit & Center Figure
      </Button>

      <Panel>
        <PanelHeader title="Interactive Margins (px)" />
        <SliderField
          label="Top Margin"
          min={15}
          max={100}
          value={styles.marginTop || 45}
          onChange={(marginTop) => updateStyles({ marginTop })}
        />
        <SliderField
          label="Bottom Margin (Tick spacing)"
          min={20}
          max={140}
          value={styles.marginBottom || 55}
          onChange={(marginBottom) => updateStyles({ marginBottom })}
        />
        {/* The names of the studies, pathways or genes decide the left side of their charts, and the names of the axes both sides of a radar chart. */}
        {!isForest(chartType) && !isEnrichment(chartType) && !isOncoprint(chartType) && !isRadar(chartType) && (
          <SliderField
            label="Left Margin (Y axis label)"
            min={25}
            max={150}
            value={styles.marginLeft || 65}
            onChange={(marginLeft) => updateStyles({ marginLeft })}
          />
        )}
        {!isRadar(chartType) && (
          <SliderField
            label="Right Margin"
            min={15}
            max={150}
            value={styles.marginRight || 30}
            onChange={(marginRight) => updateStyles({ marginRight })}
          />
        )}
      </Panel>
    </div>
  );
}
