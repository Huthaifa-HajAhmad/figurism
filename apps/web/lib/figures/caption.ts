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

/** The parts of a caption in the order of the panels. A panel without a note is described by its title. */
export function captionParts({ title, introduction, panels, letterFormat }: Caption) {
  const notes = [...panels]
    .sort((a, b) => a.slotIndex - b.slotIndex)
    .map(({ letter, slotIndex, captionNote, title: panelTitle }) => ({
      letter: formatPanelLetter(letter || String.fromCharCode(65 + slotIndex), letterFormat),
      text: captionNote || `${panelTitle}.`,
    }));
  return { title: `${title}.`, introduction, notes };
}

function buildCaption(caption: Caption, bold: (text: string) => string, clean: (text: string) => string) {
  const { title, introduction, notes } = captionParts(caption);
  const texts = notes.map(({ letter, text }) => `${bold(clean(letter))} ${clean(text)}`);
  return [bold(clean(title)), clean(introduction), ...texts].filter(Boolean).join(' ');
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
