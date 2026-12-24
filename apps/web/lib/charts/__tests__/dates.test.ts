import { afterAll, beforeAll, expect, it } from 'vitest';
import { createDateReader } from '../dates';

const zone = process.env.TZ;
beforeAll(() => { process.env.TZ = 'America/New_York'; });
afterAll(() => {
  if (zone === undefined) delete process.env.TZ;
  else process.env.TZ = zone;
});

// The axis writes its dates in the time zone of the computer. A day that is read in another zone would move to the day before.
it.each(['2024-01-20', '01/20/2024', '20 Jan 2024'])('reads "%s" as midnight on this computer', (text) => {
  expect(createDateReader([text])!(text)).toBe(new Date(2024, 0, 20).getTime());
});

it('reads a month and a year as their first day', () => {
  expect(createDateReader(['2024-03'])!('2024-03')).toBe(new Date(2024, 2, 1).getTime());
  expect(createDateReader(['2024'])!('2024')).toBe(new Date(2024, 0, 1).getTime());
});
