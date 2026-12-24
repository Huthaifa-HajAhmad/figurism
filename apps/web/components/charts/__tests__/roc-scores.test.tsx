import React from 'react';
import { render } from '@testing-library/react';
import { expect, it } from 'vitest';
import { chartGroups } from '@/lib/charts/groups';
import type { Row } from '@/lib/charts/values';
import { RocCurve } from '../renderers/RocCurve';

const mappings = { score: 's', outcome: 'd', group: 'm' };
const rows = (name: string, cases: number[], controls: number[]): Row[] => [
  ...cases.map((s) => ({ m: name, s, d: 'case' })),
  ...controls.map((s) => ({ m: name, s, d: 'control' })),
];

function draw(data: Row[], styles = {}, columns: Record<string, string> = mappings) {
  const { container } = render(<RocCurve data={data} config={{ mappings: columns }} styles={styles} width={800} height={500} />);
  return {
    curves: container.querySelectorAll('.roc-curve').length,
    text: [...container.querySelectorAll('text')].map((node) => node.textContent).join(' ').replace(/\s+/g, ' '),
  };
}

it('calculates the curves of a table with one score for each patient', () => {
  const data = [...rows('A', [3, 4, 6], [1, 2, 5]), ...rows('B', [1, 4], [2, 3])];
  const { curves, text } = draw(data);
  expect(curves).toBe(2);
  expect(text).toMatch(/A \(AUC = 0\.78, 95% CI 0\.\d\d–1\.00\)/);
  expect(text).toMatch(/B \(AUC = 0\.50, 95% CI/);
  expect(text).toContain('DeLong');
});

it('says when an area below 0.5 may come from the wrong direction, and can turn it', () => {
  const data = rows('A', [1, 2, 4], [3, 5, 6]);
  const { text } = draw(data);
  expect(text).toContain('AUC = 0.11');
  expect(text).toContain('A: the AUC is below 0.5, so check whether lower scores mean the event');
  const turned = draw(data, { lowerScoreIsEvent: true }).text;
  expect(turned).toContain('AUC = 0.89');
  expect(turned).toContain('Lower scores count as the event');
  expect(turned).not.toContain('below 0.5');
});

it('mentions rows and models that are not in the figure', () => {
  const data = [...rows('A', [3, 4, 6], [1, 2, 5]), ...rows('Only cases', [1, 2], []), { m: 'A', s: 2, d: 'unknown' }, { m: 'A', s: null, d: 'case' }];
  const { curves, text } = draw(data);
  expect(curves).toBe(1);
  expect(text).toContain('1 row without a usable value in "s" is left out');
  expect(text).toContain('1 row without a clear result in "d" is left out');
  expect(text).toContain('Only cases has no curve: it needs patients with and without the event');
  expect(chartGroups('roc-curve', data, mappings)).toEqual(['A']);
});

it('says which patients a note means when the model of some rows is empty', () => {
  const { text } = draw([...rows('A', [4, 5, 2], [1, 2, 3]), ...rows('', [4], [])]);
  expect(text).toContain('The rows without a model name have no curve: they need patients with and without the event');
});

it('shows no interval when it cannot be calculated', () => {
  const { text } = draw(rows('A', [4, 5], [1, 2]));
  expect(text).toContain('A (AUC = 1.00)');
  expect(text).toContain('A has no confidence interval');
  expect(text).not.toContain('DeLong');
});

it('explains a result column that it cannot read', () => {
  expect(draw([{ m: 'A', s: 1, d: 0 }, { m: 'A', s: 2, d: 1 }, { m: 'A', s: 3, d: 2 }]).text).toMatch(/result must be/i);
});

it('asks for either kind of table', () => {
  expect(draw([{ q: 1 }], {}, {}).text).toMatch(/positive rate, or with a score/i);
});

it('also points out the direction when every patient with the event has a lower score', () => {
  expect(draw(rows('A', [1, 2, 3], [4, 5, 6])).text).toContain('A: the AUC is below 0.5');
});

it('gives the right reason when all scores are equal', () => {
  const { text } = draw(rows('A', [5, 5, 5], [5, 5, 5]));
  expect(text).toContain('A has no confidence interval: all scores are equal');
  expect(draw(rows('A', [4, 5], [1, 2])).text).toContain('no confidence interval: the scores of the two results do not overlap');
  expect(draw(rows('A', [2], [1, 3])).text).toContain('no confidence interval: it needs two patients with each result');
});
