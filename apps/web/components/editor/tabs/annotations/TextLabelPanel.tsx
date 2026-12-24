import React from 'react';
import { Button } from '@/components/ui/Button';
import { INPUT_CLASS } from '@/components/ui/field';
import { createTextLabel, type TextDraft } from '../../annotation-factory';
import { Panel, PanelHeader } from '../../fields/Panel';
import { SliderField } from '../../fields/SliderFields';
import type { FigureEditor } from '../../useFigureEditor';

interface TextLabelPanelProps extends Pick<FigureEditor, 'addAnnotations'> {
  placeholder: string;
  draft: TextDraft;
  updateDraft: (changes: Partial<TextDraft>) => void;
}

export function TextLabelPanel({ placeholder, draft, updateDraft, addAnnotations }: TextLabelPanelProps) {
  const addLabel = () => {
    addAnnotations([createTextLabel(draft)]);
    updateDraft({ text: '' });
  };

  return (
    <Panel>
      <PanelHeader title="Manuscript Text Annotation" />
      <input
        type="text"
        aria-label="Text of the label"
        value={draft.text}
        onChange={(e) => updateDraft({ text: e.target.value })}
        placeholder={placeholder}
        className={INPUT_CLASS}
      />
      <div className="grid grid-cols-2 gap-3">
        <SliderField label="X Position" unit="%" min={5} max={95} value={draft.xPercent} onChange={(xPercent) => updateDraft({ xPercent })} />
        <SliderField label="Y Position" unit="%" min={5} max={95} value={draft.yPercent} onChange={(yPercent) => updateDraft({ yPercent })} />
      </div>
      <Button className="w-full" onClick={addLabel} disabled={!draft.text.trim()}>
        + Add Text Label
      </Button>
    </Panel>
  );
}
