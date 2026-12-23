import { describe, expect, it } from 'vitest';
import { describeChart } from '../describe-chart';

const rows = [
  { arm: 'Placebo', response: 1, sex: 'f' },
  { arm: 'Drug', response: 2, sex: 'm' },
  { arm: 'Not measured', response: null, sex: 'm' },
];

describe('the text that replaces a chart for people who cannot see it', () => {
  it('names the kind of chart, the title, the columns and the groups that are drawn', () => {
    const text = describeChart('box-plot', rows, { title: 'Response by arm', mappings: { x: 'arm', y: 'response' } });
    expect(text).toMatch(/^Box Plot.*: Response by arm\. /);
    expect(text).toContain('arm');
    expect(text).toContain('response');
    expect(text).toMatch(/Groups: Placebo, Drug\.$/);
  });

  it('leaves out what is not known', () => {
    expect(describeChart('box-plot', rows, {})).toMatch(/^Box Plot[^:.]*\.$/);
    expect(describeChart('unknown', rows, {})).toBe('Chart.');
  });

  it('counts the groups that are too many to read out', () => {
    const many = Array.from({ length: 15 }, (_, i) => ({ arm: `G${i + 1}`, response: i }));
    const text = describeChart('box-plot', many, { mappings: { x: 'arm', y: 'response' } });
    expect(text).toMatch(/G9, G10 and 5 more\.$/);
  });
});
