import { describe, expect, it } from 'vitest';
import { captionToLatex, captionToMarkdown } from '../caption';
import type { CompositePanelSlot } from '../types';

const panel = (slotIndex: number, title: string, captionNote?: string): CompositePanelSlot => ({
  id: title, slotIndex, letter: 'AB'[slotIndex], templateId: 'bar-chart', title, captionNote, data: [], columnMappings: {}, styles: {},
});
const caption = {
  title: 'Figure 1', introduction: '', letterFormat: '(A)' as const,
  panels: [panel(1, 'Survival'), panel(0, 'Expression', '50% of p_values & more')],
};

describe('figure captions', () => {
  it('lists the panels in order and invents no text', () => {
    expect(captionToMarkdown(caption)).toBe('**Figure 1.** **(A)** 50% of p_values & more **(B)** Survival.');
  });

  it('escapes characters that are commands in LaTeX', () => {
    const latex = captionToLatex(caption, 'figure-1');
    expect(latex).toContain('50\\% of p\\_values \\& more');
    expect(latex).toContain('{figure-1.pdf}');
  });

  it('does not change the order of the panels it receives', () => {
    captionToMarkdown(caption);
    expect(caption.panels.map((p) => p.slotIndex)).toEqual([1, 0]);
  });
});
