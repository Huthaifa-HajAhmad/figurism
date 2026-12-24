import { describe, expect, it } from 'vitest';
import { changeAllSteps, record, redo, startHistory, undo } from '../figure-history';

const start = startHistory({ title: 'A', size: 1 });

describe('history of a figure', () => {
  it('goes back and forward again', () => {
    const changed = record(start, { title: 'B' }, { time: 0 });
    expect(undo(changed).present).toEqual({ title: 'A', size: 1 });
    expect(redo(undo(changed)).present).toEqual({ title: 'B', size: 1 });
  });

  it('stays as it is when there is nothing to undo or redo', () => {
    expect(undo(start)).toBe(start);
    expect(redo(start)).toBe(start);
  });

  it('makes one step out of fast changes to the same setting', () => {
    let history = start;
    for (const [size, time] of [[2, 0], [3, 300], [4, 900], [5, 1500]]) {
      history = record(history, { size }, { time, group: 'size' });
    }
    expect(history.present.size).toBe(5);
    expect(undo(history).present.size).toBe(1);
  });

  it('makes one step out of one pull with the mouse, also with a pause, and a new step for the next pull', () => {
    let history = record(start, { size: 2 }, { time: 0, group: 'size', movement: 'pull 1' });
    history = record(history, { size: 3 }, { time: 5000, group: 'size', movement: 'pull 1' });
    expect(undo(history).present.size).toBe(1);
    history = record(history, { size: 4 }, { time: 5100, group: 'size', movement: 'pull 2' });
    expect(undo(history).present.size).toBe(3);
    // Right after the pull, the user types a value.
    history = record(history, { size: 5 }, { time: 5200, group: 'size' });
    expect(undo(history).present.size).toBe(4);
  });

  it('starts a new step after a pause, and for another setting', () => {
    const first = record(start, { size: 2 }, { time: 0, group: 'size' });
    const afterPause = record(first, { size: 3 }, { time: 5000, group: 'size' });
    expect(undo(afterPause).present.size).toBe(2);
    const otherSetting = record(first, { title: 'B' }, { time: 10, group: 'title' });
    expect(undo(otherSetting).present).toEqual({ title: 'A', size: 2 });
  });

  it('starts a new step after undo, so the undone state is not mixed with the new change', () => {
    const two = record(record(start, { size: 2 }, { time: 0, group: 'size' }), { size: 3 }, { time: 5000, group: 'size' });
    const again = record(undo(two), { size: 9 }, { time: 5100, group: 'size' });
    expect(undo(again).present.size).toBe(2);
    expect(redo(again)).toBe(again);
  });

  it('does not record a change that changes nothing', () => {
    expect(record(start, { title: 'A' }, { time: 0 })).toBe(start);
  });

  it('forgets the oldest steps of a very long session', () => {
    let history = start;
    for (let i = 0; i < 500; i++) history = record(history, { size: i + 10 }, { time: i });
    expect(history.past.length).toBeLessThanOrEqual(100);
  });
});

it('can change every step, so that a removed value does not come back with undo or redo', () => {
  const history = undo(record(record(start, { title: 'B' }, { time: 0 }), { title: 'C' }, { time: 1 }));
  const changed = changeAllSteps(history, (step) => ({ ...step, title: `${step.title}!` }));
  expect([undo(changed), changed, redo(changed)].map(({ present }) => present.title)).toEqual(['A!', 'B!', 'C!']);
});
