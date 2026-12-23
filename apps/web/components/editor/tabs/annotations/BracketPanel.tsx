import React, { useId, useMemo } from 'react';
import { Tag } from 'lucide-react';
import { barName, readBars } from '@/lib/charts/bars';
import type { Row } from '@/lib/charts/values';
import { createBracket, uniqueLabels, type BracketDraft } from '../../annotation-factory';
import { Panel, PanelHeader } from '../../fields/Panel';
import { PanelSliderField } from '../../fields/SliderFields';
import type { FigureEditor } from '../../useFigureEditor';

interface GroupSelectProps {
  label: string;
  value: string;
  groups: string[];
  onChange: (group: string) => void;
}

function GroupSelect({ label, value, groups, onChange }: GroupSelectProps) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="text-[11px] text-gray-600 block mb-1">{label}</label>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full bg-white border border-gray-200 rounded px-2 py-1 text-xs text-gray-700"
      >
        {groups.map((group) => (
          <option key={group} value={group}>{group}</option>
        ))}
      </select>
    </div>
  );
}

function NotationField({ value, onChange }: { value: string; onChange: (notation: string) => void }) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="text-[11px] text-gray-600 block mb-1">Significance Notation</label>
      <div className="grid grid-cols-4 gap-1 mb-2">
        {['***', '**', '*', 'ns'].map((notation) => (
          <button
            key={notation}
            type="button"
            aria-pressed={value === notation}
            onClick={() => onChange(notation)}
            className={`py-1 text-xs font-semibold rounded border transition-colors ${
              value === notation
                ? 'bg-[#0D7377] text-white border-[#0D7377]'
                : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
            }`}
          >
            {notation}
          </button>
        ))}
      </div>
      <input
        id={id}
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="e.g. p = 0.002"
        className="w-full bg-white border border-gray-200 rounded px-2 py-1 text-xs focus:border-[#0D7377]"
      />
    </div>
  );
}

/** The names that a bracket can connect: the categories, and the single bars of a grouped bar chart. */
function bracketTargets(data: Row[], headers: string[], { x, y, group }: Record<string, string>): string[] {
  const categories = uniqueLabels(data, x || group || headers[0]);
  if (!x || !y || !group) return categories;
  return [...categories, ...readBars(data, { x, y, group }).map((bar) => barName(bar.category, bar.group))];
}

interface BracketPanelProps extends Pick<FigureEditor, 'data' | 'headers' | 'mappings' | 'addAnnotations'> {
  draft: BracketDraft;
  updateDraft: (changes: Partial<BracketDraft>) => void;
}

export function BracketPanel({ data, headers, mappings, addAnnotations, draft, updateDraft }: BracketPanelProps) {
  const groups = useMemo(() => bracketTargets(data, headers, mappings), [data, headers, mappings]);
  // The draft can hold groups of an earlier chart or table.
  const chosenOr = (chosen: string, other: string) => (groups.includes(chosen) ? chosen : other);
  const group1 = chosenOr(draft.group1, groups[0]);
  const group2 = chosenOr(draft.group2, groups[1] ?? groups[0]);

  return (
    <Panel>
      <PanelHeader title="Significance Brackets" note="P-Value" icon={Tag} />
      <div className="grid grid-cols-2 gap-2">
        <GroupSelect label="Group 1 (Left)" value={group1} groups={groups} onChange={(group) => updateDraft({ group1: group })} />
        <GroupSelect label="Group 2 (Right)" value={group2} groups={groups} onChange={(group) => updateDraft({ group2: group })} />
      </div>
      <NotationField value={draft.label} onChange={(label) => updateDraft({ label })} />
      <PanelSliderField
        label="Elevation Above Bars"
        min={10}
        max={120}
        value={draft.elevation}
        onChange={(elevation) => updateDraft({ elevation })}
      />
      <button
        onClick={() => addAnnotations([createBracket({ ...draft, group1, group2 })])}
        disabled={!draft.label.trim() || group1 === group2}
        className="disabled:opacity-50 w-full py-1.5 bg-[#0D7377]/10 hover:bg-[#0D7377]/20 text-[#0D7377] text-xs font-semibold rounded-lg border border-[#0D7377]/30 transition-colors flex items-center justify-center gap-1.5"
      >
        <span>+ Add P-Value Bracket</span>
      </button>
    </Panel>
  );
}
