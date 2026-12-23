import type { CompositePanelSlot, PanelLetterFormat } from './types';
import { formatPanelLetter } from '@/components/composer/layout-math';

interface Caption {
  title: string;
  introduction: string;
  panels: CompositePanelSlot[];
  letterFormat: PanelLetterFormat;
}

const LATEX_CHARACTERS: Record<string, string> = {
  '\\': '\\textbackslash{}', '~': '\\textasciitilde{}', '^': '\\textasciicircum{}',
};

/** Characters such as % and _ are commands in LaTeX. A "%" would hide the rest of the line. */
const escapeLatex = (text: string) =>
  text.replace(/[\\~^&%$#_{}]/g, (character) => LATEX_CHARACTERS[character] ?? `\\${character}`);

function buildCaption({ title, introduction, panels, letterFormat }: Caption, bold: (text: string) => string, clean: (text: string) => string) {
  const notes = [...panels]
    .sort((a, b) => a.slotIndex - b.slotIndex)
    .map((panel) => {
      const letter = formatPanelLetter(panel.letter || String.fromCharCode(65 + panel.slotIndex), letterFormat);
      return `${bold(clean(letter))} ${clean(panel.captionNote || `${panel.title}.`)}`;
    });
  return [bold(clean(`${title}.`)), clean(introduction), ...notes].filter(Boolean).join(' ');
}

export function captionToMarkdown(caption: Caption): string {
  return buildCaption(caption, (text) => `**${text}**`, (text) => text);
}

export function captionToLatex(caption: Caption, fileName: string): string {
  return [
    '\\begin{figure}[htbp]',
    '  \\centering',
    `  \\includegraphics[width=\\linewidth]{${fileName}.pdf}`,
    `  \\caption{${buildCaption(caption, (text) => `\\textbf{${text}}`, escapeLatex)}}`,
    `  \\label{fig:${fileName}}`,
    '\\end{figure}',
  ].join('\n');
}
