import React, { useId, useMemo } from 'react';
import { Button } from '@/components/ui/Button';
import { ChoiceGroup } from '@/components/ui/ChoiceGroup';
import { CustomSelect } from '@/components/ui/CustomSelect';
import { INPUT_CLASS, LABEL_CLASS } from '@/components/ui/field';
import { barName, readBars } from '@/lib/charts/bars';
import type { Row } from '@/lib/charts/values';
import { createBracket, uniqueLabels, type BracketDraft } from '../../annotation-factory';
import { Panel, PanelHeader } from '../../fields/Panel';
import { SliderField } from '../../fields/SliderFields';
import type { FigureEditor } from '../../useFigureEditor';
import { TestFields } from './TestFields';
import { TestSuggestionBox } from './TestSuggestionBox';
import { useTestSuggestion } from './useTestSuggestion';

interface GroupSelectProps {
  label: string;
  value: string;
  groups: string[];
  onChange: (group: string) => void;
}

function GroupSelect({ label, value, groups, onChange }: GroupSelectProps) {
  const id = useId();
  return (
    <div className="min-w-0">
      <label htmlFor={id} className={LABEL_CLASS}>{label}</label>
      <CustomSelect id={id} size="sm" value={value} onChange={onChange} options={groups.map((group) => ({ value: group, label: group }))} />
    </div>
  );
}

const NOTATIONS = ['***', '**', '*', 'ns'].map((notation) => ({ value: notation, label: notation }));

function NotationField({ value, onChange }: { value: string; onChange: (notation: string) => void }) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className={LABEL_CLASS}>Significance Notation</label>
      <div className="mb-2">
        <ChoiceGroup label="Common notations" options={NOTATIONS} value={value} onChange={onChange} />
      </div>
      <input
        id={id}
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="e.g. p = 0.002"
        className={INPUT_CLASS}
      />
    </div>
  );
}

const LABEL_SOURCES = [{ value: 'calculated', label: 'Calculated' }, { value: 'typed', label: 'Typed by hand' }];

/**
 * The names that a bracket can connect: the categories, and the single bars of a grouped bar chart.
 * A test compares only single bars, because a category there holds several groups.
 */
function bracketTargets(data: Row[], headers: string[], { x, y, group }: Record<string, string>, isTest: boolean): string[] {
  const categories = uniqueLabels(data, x || group || headers[0]);
  if (!x || !y || !group || group === x) return categories;
  const bars = readBars(data, { x, y, group }).map((bar) => barName(bar.category, bar.group));
  return isTest ? bars : [...categories, ...bars];
}

interface BracketPanelProps extends Pick<FigureEditor, 'chartType' | 'data' | 'headers' | 'mappings' | 'annotations' | 'addAnnotations' | 'acceptTest' | 'styles' | 'updateStyles'> {
  draft: BracketDraft;
  updateDraft: (changes: Partial<BracketDraft>) => void;
}

export function BracketPanel({ draft, updateDraft, ...editor }: BracketPanelProps) {
  const { data, headers, mappings, annotations, addAnnotations, styles, updateStyles } = editor;
  const { suggestion, foundSubject, accept } = useTestSuggestion(editor, draft.elevation);
  const isCalculated = Boolean(styles.groupTest) && !draft.isTyped;
  const groups = useMemo(() => bracketTargets(data, headers, mappings, isCalculated), [data, headers, mappings, isCalculated]);
  // The draft can hold groups of an earlier chart or table.
  const chosenOr = (chosen: string, other: string) => (groups.includes(chosen) ? chosen : other);
  const group1 = chosenOr(draft.group1, groups[0]);
  const group2 = chosenOr(draft.group2, groups[1] ?? groups[0]);

  return (
    <Panel>
      <PanelHeader title="Significance Brackets">P-Value</PanelHeader>
      {suggestion && <TestSuggestionBox suggestion={suggestion} isWarning={Boolean(styles.groupTest)} onAccept={accept} />}
      <TestFields
        styles={styles} updateStyles={updateStyles} foundSubject={foundSubject}
        subjectColumns={headers.filter((header) => !Object.values(mappings).includes(header))}
      />
      {isCalculated && styles.groupTest !== 'anova' && !annotations.some((annotation) => annotation.type === 'bracket' && annotation.isCalculated) && (
        <p role="status" className="text-xs">Add a bracket for each pair of groups that you want to compare. The figure then shows its p value.</p>
      )}
      {styles.groupTest && (
        <ChoiceGroup
          label="Label of the bracket"
          options={LABEL_SOURCES}
          value={isCalculated ? 'calculated' : 'typed'}
          onChange={(source) => updateDraft({ isTyped: source === 'typed' })}
        />
      )}
      <div className="grid grid-cols-2 gap-2">
        <GroupSelect label="Group 1 (Left)" value={group1} groups={groups} onChange={(group) => updateDraft({ group1: group })} />
        <GroupSelect label="Group 2 (Right)" value={group2} groups={groups} onChange={(group) => updateDraft({ group2: group })} />
      </div>
      {!isCalculated && <NotationField value={draft.label} onChange={(label) => updateDraft({ label })} />}
      <SliderField
        label="Elevation Above Bars"
        min={10}
        max={120}
        value={draft.elevation}
        onChange={(elevation) => updateDraft({ elevation })}
      />
      <Button
        className="w-full"
        onClick={() => addAnnotations([createBracket({ ...draft, group1, group2 }, isCalculated)])}
        disabled={(!isCalculated && !draft.label.trim()) || group1 === group2}
      >
        + Add P-Value Bracket
      </Button>
    </Panel>
  );
}
