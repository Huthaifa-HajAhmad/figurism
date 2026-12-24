import React, { useId, useMemo } from 'react';
import { Pin } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { INPUT_CLASS, LABEL_CLASS } from '@/components/ui/field';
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
        className={INPUT_CLASS}
      />
      <datalist id={`${id}-features`}>
        {matches.slice(0, MAX_SUGGESTIONS).map((name) => (
          <option key={name} value={name} />
        ))}
      </datalist>
      {matches.length > MAX_SUGGESTIONS && (
        <p className="text-caption text-text-secondary mt-1">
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

  // Coordinates of a PCA or UMAP have no such column: a high value there is not striking.
  const valueColumn = mappings.pvalue || mappings.count || mappings.y;

  return (
    <Panel>
      <PanelHeader title="Feature Callout Pins">Outliers</PanelHeader>
      {valueColumn && (
        <Button className="w-full" onClick={() => addAnnotations(createOutlierPins(data, valueColumn, labelColumn))}>
          <Pin className="w-4 h-4" />
          Pin Top 3 Outliers
        </Button>
      )}
      <div>
        <span className={LABEL_CLASS}>Manual Callout Pin</span>
        <div className="flex gap-2 items-start">
          <FeatureField features={features} value={chosenFeature} onChange={onChooseFeature} />
          <Button onClick={() => feature && addAnnotations([createPin(feature)])} disabled={!feature}>
            + Pin
          </Button>
        </div>
      </div>
    </Panel>
  );
}
