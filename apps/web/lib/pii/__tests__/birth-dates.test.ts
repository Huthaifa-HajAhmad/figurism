import { describe, expect, it } from 'vitest';
import { agesToday } from '../birth-dates';

const TODAY = new Date(2026, 5, 15);
const ages = (...dates: string[]) => agesToday(dates, TODAY);

describe('ages from dates of birth', () => {
  it.each([
    ['1980-06-15', 46], ['1980-06-16', 45], ['28/02/1980', 46], ['28.02.1980', 46], ['16.06.1980', 45], ['1980/07/01', 45],
    ['16 June 1980', 45], ['Jun 14, 1980', 46], ['1980-06-15T00:00:00.000Z', 46], ['06/16/1980', 45],
  ])('reads %s as %i years', (date, age) => {
    expect(ages(date)).toEqual([age]);
  });

  it('lets the other dates of the column decide whether the day or the month comes first', () => {
    // 05/07/1980 is either 5 July, before the birthday, or 7 May, after it.
    expect(ages('05/07/1980', '28/02/1980')).toEqual([45, 46]);
    expect(ages('05/07/1980', '02/28/1980')).toEqual([46, 46]);
  });

  it('gives an age for an unclear date only when both orders lead to the same one', () => {
    expect(ages('05/01/1980')).toEqual([46]);
    expect(ages('05/07/1980')).toEqual(['REDACTED']);
    // With dots, the day always comes first.
    expect(ages('05.07.1980')).toEqual([45]);
  });

  it('refuses dates that do not exist or cannot be a birthday of a living person', () => {
    expect(ages('31/02/1980', '2090-01-01', '1850-01-01', '1980-13-01', 'unknown', '1980')).toEqual(Array(6).fill('REDACTED'));
  });

  it('reads a year with two digits only when one century is possible', () => {
    expect(ages('28.02.80')).toEqual([46]);
    // 2015 and 1915 are both possible.
    expect(ages('28.02.15')).toEqual(['REDACTED']);
  });
});
