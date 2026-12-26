import { describe, expect, it } from 'vitest';
import { parseEvents } from '../events';

describe('parseEvents', () => {
  it.each([
    [[1, 0, '1', '0'], [true, false, true, false]],
    [[true, false], [true, false]],
    [['Died', 'alive', 'censored', 'Dead'], [true, false, false, true]],
    [['1:DECEASED', '0:LIVING'], [true, false]],
    [['1: Alive', '0: Dead'], [false, true]],
    [['1:Alive (censored)', '0:Dead (event)'], [false, true]],
    [['1:No event', '0:Event'], [false, true]],
    [['1:DiseaseFree', '2:Recurred'], [false, true]],
    // The files of cBioPortal. Some of their words are unclear, so the number decides.
    [['0:DiseaseFree', '1:Recurred/Progressed'], [false, true]],
    [['0:CENSORED', '1:PROGRESSION'], [false, true]],
    [['0:ALIVE OR DEAD TUMOR FREE', '1:DEAD WITH TUMOR'], [false, true]],
    // Here the clear words contradict the number, so it says nothing about the unclear word.
    [['1:Alive', '0:Dead', '1:Lost'], [false, true, null]],
    [['0:Lost', '1:Dead', '2:Other cause'], [null, true, null]],
    // A word that says the event did not happen.
    [['0:Progression free', '1:Progressed'], [false, true]],
    [['1:Event-free', '2:Event'], [false, true]],
    [['1:Not recurred', '0:Recurred'], [false, true]],
    [['1:Dead tumor free', '0:Alive'], [true, false]],
    // "No data" is not an answer.
    [['0:No data', '1:Alive', '2:Dead'], [null, false, true]],
    // The word is clear, and the number can have another coding.
    [['1:ALIVE', '2:DECEASED'], [false, true]],
    [['1:LIVING', '0:DECEASED'], [false, true]],
    [['1:Recurred', '0:DiseaseFree', '2:Unknown'], [true, false, null]],
    [['yes', 'no', '', null, 'unclear'], [true, false, null, null, null]],
  ])('reads %j', (values, expected) => {
    expect(parseEvents(values)).toEqual(expected);
  });

  it('understands the coding 1 = censored, 2 = died of the R package "survival"', () => {
    expect(parseEvents([1, 2, 2, 1])).toEqual([false, true, true, false]);
  });

  it('does not guess when a column has more than two codes, such as a tumour grade', () => {
    expect(parseEvents([0, 1, 2])).toEqual([null, null, null]);
    expect(parseEvents([1, 2, 3])).toEqual([null, null, null]);
    expect(parseEvents([1, 2, 4])).toEqual([null, null, null]);
    expect(parseEvents([-1, 1, 2])).toEqual([null, null, null]);
    expect(parseEvents([1, 2, 2.5])).toEqual([null, null, null]);
    // Words beside the 2: it is not the coding of "survival".
    expect(parseEvents(['yes', 'no', '2'])).toEqual([null, null, null]);
    expect(parseEvents([1, 2, 'NA'])).toEqual([false, true, null]);
    // 9 often stands for a missing answer.
    expect(parseEvents([1, 2, 9])).toEqual([false, true, null]);
  });
});

it.each([
  ['0:No disease progression', '1:Disease progression'],
  ['0:No evidence of recurrence', '1:Recurrence'],
  ['0:Not-recurred', '1:Recurred'],
  ['0:Non-relapse', '1:Relapse'],
  ['0:Free of progression', '1:Progression'],
  ['1:NO_EVENT', '2:EVENT'],
  // The word between is not known, so the number decides.
  ['0:Not yet progressed', '1:Progressed'],
])('reads "%s" as no event', (without, withEvent) => expect(parseEvents([without, withEvent])).toEqual([false, true]));

it('never reads a denied event as an event', () => {
  expect(parseEvents(['1:No-event', '0:Other'])).toEqual([false, null]);
  expect(parseEvents(['1:Died, no autopsy', '0:Alive'])).toEqual([true, false]);
});

it('lets the number decide when "not" stands behind the event', () => {
  expect(parseEvents(['0:Death not observed', '1:Death observed'])).toEqual([false, true]);
  expect(parseEvents(['0:Alive', '1:Died, not of the tumor'])).toEqual([false, true]);
});

it.each([
  ['0:Never progressed', '1:Progressed'],
  ['0:Absence of recurrence', '1:Recurrence'],
  ['0:Progression absent', '1:Progression present'],
  ['0:Recurrence: No', '1:Recurrence: Yes'],
  ['0:Death: None', '1:Death: Yes'],
])('does not count "%s" as an event', (without, withEvent) => expect(parseEvents([without, withEvent])).toEqual([false, true]));

it('reads "no" for every event that "or" connects', () => {
  expect(parseEvents(['1:No progression or death', '0:Other'])).toEqual([false, null]);
});
