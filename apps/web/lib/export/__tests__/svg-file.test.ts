import { describe, expect, it } from 'vitest';
import { findChartSvg, toFileName, toSvgFile } from '../svg-file';

describe('findChartSvg', () => {
  it('finds the chart, not an icon in front of it', () => {
    const container = document.createElement('div');
    container.innerHTML = '<button><svg id="icon"></svg></button><svg id="chart" data-figure="true"></svg>';
    expect(findChartSvg(container)?.id).toBe('chart');
  });
});

describe('toSvgFile', () => {
  it('gives the size in millimetres, because drawing programs read pixels in different ways', () => {
    const container = document.createElement('div');
    container.innerHTML = '<svg width="192" height="96" viewBox="0 0 192 96" class="shadow" style="width: 192px"><text>a &lt; b</text></svg>';
    const file = toSvgFile(container.querySelector('svg')!);
    expect(file).toContain('width="50.8mm"');
    expect(file).toContain('height="25.4mm"');
    expect(file).toContain('viewBox="0 0 192 96"');
    expect(file).toContain('a &lt; b');
    expect(file).not.toMatch(/class=|style=/);
  });
});

describe('toFileName', () => {
  it.each([['Figure 1: TP53 & MDM2', 'figure-1-tp53-mdm2'], ['  ', 'figure'], ['شكل', 'شكل'], ['../../etc', 'etc']])(
    'turns "%s" into "%s"',
    (title, name) => {
      expect(toFileName(title)).toBe(name);
    }
  );
});

it('names the colour of the axes, because PowerPoint does not know "currentColor"', () => {
  document.body.innerHTML = '<svg width="96" height="96"><g fill="none"><path stroke="currentColor"/><text fill="currentColor">1</text></g></svg>';
  const file = toSvgFile(document.querySelector('svg')!);
  expect(file).not.toContain('currentColor');
  expect(file).toContain('stroke="#000000"');
  expect(document.querySelector('path')!.getAttribute('stroke')).toBe('currentColor');
});
