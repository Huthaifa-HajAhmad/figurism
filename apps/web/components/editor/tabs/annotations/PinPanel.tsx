import React, { useMemo } from 'react';
import { Pin, Zap } from 'lucide-react';
import { pickColumn } from '@/lib/charts/values';
import { createOutlierPins, createPin, uniqueLabels } from '../../annotation-factory';
import { Panel, PanelHeader } from '../../fields/Panel';
import type { FigureEditor } from '../../useFigureEditor';

interface PinPanelProps extends Pick<FigureEditor, 'data' | 'headers' | 'mappings' | 'addAnnotations'> {
  chosenFeature: string;
  onChooseFeature: (feature: string) => void;
}

export function PinPanel({ data, headers, mappings, addAnnotations, chosenFeature, onChooseFeature }: PinPanelProps) {
  const labelColumn =
    mappings.label || mappings.rsid || mappings.hgvsp || pickColumn(data, 'label', []) || mappings.x || headers[0];
  const features = useMemo(() => uniqueLabels(data, labelColumn), [data, labelColumn]);
  const feature = chosenFeature || features[0];

  const pinTopOutliers = () => {
    const valueColumn = mappings.pvalue || mappings.count || mappings.y;
    if (valueColumn) addAnnotations(createOutlierPins(data, valueColumn, labelColumn));
  };

  return (
    <Panel>
      <PanelHeader title="Feature Callout Pins" note="Outliers" icon={Pin} />
      <button
        onClick={pinTopOutliers}
        className="w-full py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-semibold rounded-lg border border-amber-200 transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
      >
        <Zap className="w-3.5 h-3.5 text-amber-600" />
        <span>⚡ Pin Top 3 Outliers</span>
      </button>
      <div className="space-y-2 pt-2 border-t border-gray-200/60">
        <label className="text-[11px] text-gray-600 block">Manual Callout Pin</label>
        <div className="flex gap-2">
          <select
            value={feature}
            onChange={(e) => onChooseFeature(e.target.value)}
            className="flex-1 bg-white border border-gray-200 rounded px-2 py-1 text-xs text-gray-700"
          >
            {features.slice(0, 50).map((name) => (
              <option key={name} value={name}>{name}</option>
            ))}
          </select>
          <button
            onClick={() => feature && addAnnotations([createPin(feature)])}
            className="px-3 py-1 bg-white border border-gray-200 hover:border-[#0D7377] text-gray-700 hover:text-[#0D7377] text-xs font-semibold rounded transition-colors"
          >
            + Pin
          </button>
        </div>
      </div>
    </Panel>
  );
}
