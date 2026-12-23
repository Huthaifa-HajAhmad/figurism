import React from 'react';
import { createTextLabel, type TextDraft } from '../../annotation-factory';
import { Panel } from '../../fields/Panel';
import { RangeInput } from '../../fields/RangeInput';
import type { FigureEditor } from '../../useFigureEditor';

interface PositionFieldProps {
  label: string;
  value: number;
  onChange: (percent: number) => void;
}

function PositionField({ label, value, onChange }: PositionFieldProps) {
  return (
    <div>
      <div className="flex justify-between text-[10px] text-gray-600 mb-0.5">
        <span>{label}</span>
        <span>{value}%</span>
      </div>
      <RangeInput label={label} min={5} max={95} value={value} onChange={onChange} />
    </div>
  );
}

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
      <span className="text-xs font-bold text-gray-800 uppercase tracking-wide block">Manuscript Text Annotation</span>
      <div className="space-y-2">
        <input
          type="text"
          aria-label="Text of the label"
          value={draft.text}
          onChange={(e) => updateDraft({ text: e.target.value })}
          placeholder={placeholder}
          className="w-full bg-white border border-gray-200 rounded px-2.5 py-1 text-xs focus:border-[#0D7377]"
        />
        <div className="grid grid-cols-2 gap-2">
          <PositionField label="X Position" value={draft.xPercent} onChange={(xPercent) => updateDraft({ xPercent })} />
          <PositionField label="Y Position" value={draft.yPercent} onChange={(yPercent) => updateDraft({ yPercent })} />
        </div>
        <button
          onClick={addLabel}
          disabled={!draft.text.trim()}
          className="w-full py-1 bg-white border border-gray-200 hover:border-[#0D7377] text-gray-700 hover:text-[#0D7377] text-xs font-semibold rounded disabled:opacity-50 transition-colors cursor-pointer"
        >
          + Add Text Label
        </button>
      </div>
    </Panel>
  );
}
