import React, { useId, useMemo } from 'react';
import { Pin, Zap } from 'lucide-react';
import { pickColumn } from '@/lib/charts/values';
import { createOutlierPins, createPin, uniqueLabels } from '../../annotation-factory';
import { Panel, PanelHeader } from '../../fields/Panel';
import type { FigureEditor } from '../../useFigureEditor';

/** A longer list makes the page slow. Typing a part of a name brings the other features into the list. */
const MAX_SUGGESTIONS = 50;

interface FeatureFieldProps {
  features: string[];
  value: string;
  onChange: (feature: string) => void;
}

function FeatureField({ features, value, onChange }: FeatureFieldProps) {
  const id = useId();
  const matches = useMemo(
    () => features.filter((name) => name.toLowerCase().includes(value.trim().toLowerCase())),
    [features, value]
  );
  return (
    <div className="flex-1 min-w-0">
      <input
        id={id}
        list={`${id}-features`}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={`e.g. ${features[0] ?? 'TP53'}`}
        aria-label="Manual Callout Pin"
        className="w-full bg-white border border-gray-200 rounded px-2 py-1 text-xs text-gray-700"
      />
      <datalist id={`${id}-features`}>
        {matches.slice(0, MAX_SUGGESTIONS).map((name) => (
          <option key={name} value={name} />
        ))}
      </datalist>
      {matches.length > MAX_SUGGESTIONS && (
        <p className="text-[11px] text-gray-500 mt-1">
          The list shows the first {MAX_SUGGESTIONS} of {matches.length}. Type a part of the name to find others.
        </p>
      )}
    </div>
  );
}

interface PinPanelProps extends Pick<FigureEditor, 'data' | 'headers' | 'mappings' | 'addAnnotations'> {
  chosenFeature: string;
  onChooseFeature: (feature: string) => void;
}

export function PinPanel({ data, headers, mappings, addAnnotations, chosenFeature, onChooseFeature }: PinPanelProps) {
  const labelColumn =
    mappings.label || mappings.rsid || mappings.hgvsp || pickColumn(data, 'label', []) || mappings.x || headers[0];
  const features = useMemo(() => uniqueLabels(data, labelColumn), [data, labelColumn]);
  const typed = chosenFeature.trim();
  const feature = features.find((name) => name === typed) ?? features.find((name) => name.toLowerCase() === typed.toLowerCase());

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
        <span className="text-[11px] text-gray-600 block">Manual Callout Pin</span>
        <div className="flex gap-2 items-start">
          <FeatureField features={features} value={chosenFeature} onChange={onChooseFeature} />
          <button
            onClick={() => feature && addAnnotations([createPin(feature)])}
            disabled={!feature}
            className="px-3 py-1 bg-white border border-gray-200 hover:border-[#0D7377] text-gray-700 hover:text-[#0D7377] text-xs font-semibold rounded transition-colors disabled:opacity-50"
          >
            + Pin
          </button>
        </div>
      </div>
    </Panel>
  );
}
