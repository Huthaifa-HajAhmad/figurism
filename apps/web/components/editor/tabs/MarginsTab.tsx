import React from 'react';
import { Sparkles } from 'lucide-react';
import { isForest, isPedigree, isRadar } from '../chart-kind';
import { Panel } from '../fields/Panel';
import { PanelSliderField } from '../fields/SliderFields';
import { autoFitMargins } from '../margin-presets';
import type { StyleControlsProps } from './types';

export function MarginsTab({ chartType, styles, updateStyles }: StyleControlsProps) {
  if (isPedigree(chartType)) {
    return <p className="text-xs text-gray-600">A family tree always fits the whole figure, so it has no margins to set.</p>;
  }
  return (
    <div className="space-y-5">
      <button
        onClick={() => updateStyles(autoFitMargins(chartType))}
        className="w-full py-2 bg-[#0D7377] hover:bg-[#0b5a5d] text-white text-xs font-semibold rounded-xl shadow-xs transition-all flex items-center justify-center gap-2 cursor-pointer"
      >
        <Sparkles className="w-4 h-4" />
        <span>⚡ Auto-Fit & Center Figure</span>
      </button>

      <Panel>
        <span className="text-xs font-bold text-gray-800 uppercase tracking-wide block">Interactive Margins (px)</span>
        <PanelSliderField
          label="Top Margin"
          min={15}
          max={100}
          value={styles.marginTop || 45}
          onChange={(marginTop) => updateStyles({ marginTop })}
        />
        <PanelSliderField
          label="Bottom Margin (Tick spacing)"
          min={20}
          max={140}
          value={styles.marginBottom || 55}
          onChange={(marginBottom) => updateStyles({ marginBottom })}
        />
        {/* The names of the studies decide the left side of a forest plot, and the names of the axes both sides of a radar chart. */}
        {!isForest(chartType) && !isRadar(chartType) && (
          <PanelSliderField
            label="Left Margin (Y axis label)"
            min={25}
            max={150}
            value={styles.marginLeft || 65}
            onChange={(marginLeft) => updateStyles({ marginLeft })}
          />
        )}
        {!isRadar(chartType) && (
          <PanelSliderField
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
