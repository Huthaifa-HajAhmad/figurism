import { describe, expect, it } from 'vitest';
import type { Row } from '../values';
import { chooseOverlaps, readOverlaps } from '../overlaps';

const COLUMNS = { item: 'gene', set: 'list' };
/** One row for each letter of a list. */
const lists = (entries: Record<string, string>): Row[] => Object.entries(entries).flatMap(([list, genes]) => [...genes].map((gene) => ({ gene, list })));
const read = (data: Row[], columns: Parameters<typeof readOverlaps>[1] = COLUMNS) => readOverlaps(data, columns);
const summary = (data: Row[], columns?: Parameters<typeof readOverlaps>[1]) => read(data, columns).overlaps.map(({ sets, count }) => `${sets.join('+')} ${count}`);

describe('reading the overlaps of lists', () => {
  it('counts every item once, in the exact combination of its lists', () => {
    const data = lists({ A: 'abcdef', B: 'cdefg', C: 'fgh' });
    // c, d and e are in A and B. f is in all three, so it does not count for A and B.
    expect(summary(data)).toEqual(['A+B 3', 'A 2', 'C 1', 'B+C 1', 'A+B+C 1']);
    expect(read(data).sets).toEqual([{ name: 'A', size: 6 }, { name: 'B', size: 5 }, { name: 'C', size: 3 }]);
    expect(read(data).itemCount).toBe(8);
  });

  it('counts a repeated row once, and says so', () => {
    const data = [...lists({ A: 'ab', B: 'b' }), { gene: 'a', list: 'A' }, { gene: ' a ', list: 'A' }];
    expect(summary(data)).toEqual(['A 1', 'A+B 1']);
    expect(read(data).notes).toEqual(['2 repeated rows are counted once']);
  });

  it('leaves out rows without a name, and says so', () => {
    expect(read([...lists({ A: 'ab', B: 'b' }), { gene: '', list: 'A' }, { gene: 'c', list: null }]).notes).toEqual(['2 rows without a usable value in "gene" or "list" are left out']);
  });

  describe('with a column that says yes or no', () => {
    const columns = { ...COLUMNS, member: 'member' };
    const row = (gene: string, list: string, member: unknown) => ({ gene, list, member });

    it('uses only the rows with a yes', () => {
      const data = [row('a', 'A', 1), row('a', 'B', 0), row('b', 'A', '1'), row('b', 'B', 1), row('c', 'A', 0), row('c', 'B', 0)];
      expect(summary(data, columns)).toEqual(['A 1', 'A+B 1']);
      expect(read(data, columns).notes).toEqual(['1 entry of "gene" is in none of the lists']);
    });

    it.each([['TRUE', 'FALSE'], ['yes', 'No'], [true, false]])('understands %s and %s', (yes, no) => {
      expect(summary([row('a', 'A', yes), row('a', 'B', no), row('b', 'B', yes)], columns)).toEqual(['A 1', 'B 1']);
    });

    it('reads "-" as a no only beside "+", because it can also mean that nothing is known', () => {
      expect(summary([row('a', 'A', '+'), row('a', 'B', '-'), row('b', 'A', '+'), row('b', 'B', '+')], columns)).toEqual(['A 1', 'A+B 1']);
      expect(summary([row('a', 'A', 1), row('a', 'B', '-'), row('b', 'A', 1), row('b', 'B', 1)], columns)).toEqual(['A+B 1']);
    });

    it('does not say that a row is counted once when its entry is left out', () => {
      const clear = [row('b', 'A', 1), row('b', 'B', 1)];
      const leftOut = '1 entry of "gene" is left out, because "member" does not clearly say yes or no';
      expect(read([row('a', 'A', 'maybe'), row('a', 'A', '???'), ...clear], columns).notes).toEqual([leftOut]);
      expect(read([row('a', 'A', 1), row('a', 'A', 1), row('a', 'B', ''), ...clear], columns).notes).toEqual([leftOut]);
      expect(read([...clear, ...clear], columns).notes).toEqual(['2 repeated rows are counted once']);
    });

    it('does not guess the combination of an item with an empty or unclear cell', () => {
      const data = [row('a', 'A', 1), row('a', 'B', ''), row('b', 'A', 1), row('b', 'B', 1), row('c', 'A', 1), row('c', 'A', 0)];
      expect(summary(data, columns)).toEqual(['A+B 1']);
      expect(read(data, columns).notes).toEqual(['2 entries of "gene" are left out, because "member" does not clearly say yes or no']);
      expect(read(data, columns).sets).toEqual([{ name: 'A', size: 1 }, { name: 'B', size: 1 }]);
    });
  });

  it('is fast for long lists', () => {
    const data = Array.from({ length: 100_000 }, (_, i) => ({ gene: `G${i % 20_000}`, list: `L${(i * 7) % 11}` }));
    const start = process.cpuUsage();
    expect(read(data).itemCount).toBe(20_000);
    expect(process.cpuUsage(start).user / 1000).toBeLessThan(1500);
  });
});

describe('choosing the overlaps that have room', () => {
  const { overlaps } = read(lists({ A: 'abcdef', B: 'cdefg', C: 'fgh' }));

  it('keeps the largest ones and counts the others', () => {
    expect(chooseOverlaps(overlaps, 2, 'gene')).toEqual({ shown: overlaps.slice(0, 2), note: '3 of 5 combinations are left out. They have 1 entry of "gene" each' });
    expect(chooseOverlaps(overlaps, 1, 'gene').note).toBe('4 of 5 combinations are left out. They have 1 to 2 entries of "gene" each');
  });

  it('says nothing when all have room', () => {
    expect(chooseOverlaps(overlaps, 5, 'gene')).toEqual({ shown: overlaps, note: '' });
  });
});
