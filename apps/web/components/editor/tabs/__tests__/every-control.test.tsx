import React from 'react';
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { ChartRenderer } from '@/components/charts/ChartRenderer';
import type { TestChoice } from '@/lib/charts/suggest-test';
import type { EditorStyles, FigureAnnotation } from '@/lib/figures/types';
import { COMPOSER_EXAMPLES } from '@/lib/sample-data/composer-examples';
import { DEFAULT_STYLES } from '../../default-styles';
import type { AnnotationDrafts } from '../../useAnnotationDrafts';
import type { FigureEditor } from '../../useFigureEditor';
import { AnnotationsTab } from '../AnnotationsTab';
import { AxesTab } from '../AxesTab';
import { MarginsTab } from '../MarginsTab';
import { MarksTab } from '../MarksTab';
import { namedRoles } from '@/lib/charts/groups';

afterEach(cleanup);

type Example = (typeof COMPOSER_EXAMPLES)[number];
type Change = { styles?: EditorStyles; annotations?: FigureAnnotation[] };

/** Settings that open more controls, and limits for the lines that they switch on. The top margin differs from the standard, so that the button for standard margins has work to do. */
const START: EditorStyles = { ...DEFAULT_STYLES, marginTop: 60, showThresholds: true, thresholdY: 2, thresholdX: 1.5, clusterRows: true };

async function drawFigure({ templateId, data, columnMappings }: Example, { styles, annotations = [] }: Change = {}) {
  const { container, unmount } = render(
    <ChartRenderer
      templateId={templateId} data={data} config={{ mappings: columnMappings }}
      styles={{ ...START, ...styles }} annotations={annotations} width={600} height={400}
    />
  );
  await waitFor(() => expect(container.querySelector('svg[data-figure] text')).not.toBeNull(), { timeout: 10000 });
  const figure = container.querySelector('svg[data-figure]')!.outerHTML;
  unmount();
  return figure;
}

/** All tabs that change how the figure looks. "record" gets every change that a control asks for. */
function renderTabs({ templateId, data, columnMappings }: Example, record: (change: Change | 'draft') => void) {
  const editor = {
    chartType: templateId, styles: START, annotations: [], data, headers: Object.keys(data[0]), mappings: columnMappings,
    updateStyles: (styles: EditorStyles) => record({ styles }),
    addAnnotations: (annotations: FigureAnnotation[]) => record({ annotations }),
    // With several groups, the user still has to mark the pairs. Only the panel changes until then.
    acceptTest: ({ test, subjectColumn }: TestChoice, annotations: FigureAnnotation[]) =>
      record(annotations.length > 0 || test === 'anova' ? { styles: { groupTest: test, testSubject: subjectColumn }, annotations } : 'draft'),
  } as unknown as FigureEditor;
  const toDraft = () => record('draft');
  const drafts: AnnotationDrafts = {
    bracket: { group1: '', group2: '', label: '***', elevation: 30 }, updateBracket: toDraft,
    pinnedFeature: '', setPinnedFeature: toDraft,
    textLabel: { text: 'A note', xPercent: 50, yPercent: 20 }, updateTextLabel: toDraft,
  };
  return render(
    <>
      <AxesTab {...editor} />
      <MarksTab {...editor} roles={namedRoles(templateId, data, columnMappings)} />
      <AnnotationsTab editor={editor} drafts={drafts} />
      <MarginsTab {...editor} />
    </>
  ).container;
}

type Control = HTMLInputElement | HTMLSelectElement | HTMLButtonElement;

function operate(control: Control) {
  if (control instanceof HTMLButtonElement) return fireEvent.click(control);
  if (control instanceof HTMLSelectElement) {
    const other = [...control.options].map((option) => option.value).filter((value) => value !== control.value);
    return fireEvent.change(control, { target: { value: other.at(-1) } });
  }
  if (control.type === 'checkbox') return fireEvent.click(control);
  if (control.getAttribute('inputmode') === 'decimal') return fireEvent.change(control, { target: { value: '2.5' } });
  const value = { range: control.max, color: '#ff0000', number: '2.5' }[control.type] ?? 'Changed';
  return fireEvent.change(control, { target: { value } });
}

const nameOf = (control: Control) =>
  control.getAttribute('aria-label') ?? (control instanceof HTMLButtonElement ? control.textContent : control.labels?.[0]?.textContent) ?? control.id;

it.each(COMPOSER_EXAMPLES.map((example) => [example.templateId, example] as const))('every control changes the figure: %s', async (_id, example) => {
  const changes: (Change | 'draft')[] = [];
  const before = await drawFigure(example);
  const tabs = renderTabs(example, (change) => changes.push(change));
  // A chosen button and a button that is switched off have nothing to change.
  const controls = [...tabs.querySelectorAll<Control>('input, select, button')].filter(
    (control) => !control.disabled && control.getAttribute('aria-pressed') !== 'true'
  );
  expect(controls.length).toBeGreaterThan(5);

  const without: string[] = [];
  for (const control of controls) {
    changes.length = 0;
    operate(control);
    const change = changes[0];
    if (change === 'draft') continue;
    if (!change || (await drawFigure(example, change)) === before) without.push(nameOf(control)!);
  }
  expect(without).toEqual([]);
}, 30000);
