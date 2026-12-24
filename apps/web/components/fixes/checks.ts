import type { FigureEditor } from '@/components/editor/useFigureEditor';
import type { EditorTab } from '@/components/editor/TabBar';
import { readableAxisName } from '@/lib/charts/axis-names';
import { textLimit } from '@/lib/charts/print-scale';
import type { DrawingFacts, Spot } from './read-drawing';

export interface Check {
  id: string;
  name: string;
  isOk: boolean;
  /** What is wrong, or what was checked. */
  text: string;
  /** The place in the figure. A check of the whole figure has none. */
  spot?: Spot;
  actions?: FixAction[];
}

export interface FixAction {
  label: string;
  run: () => void;
}

/** What an action can do. */
export interface FixTools {
  showPart: (part: EditorTab) => void;
  writeAxisTitle: (axis: 'x' | 'y') => void;
  /** Undefined where the title cannot be changed, such as on the page with several charts. */
  setAxisTitle?: (axis: 'x' | 'y', title: string) => void;
  showLeftOut: () => void;
  /** Undefined where names cannot be moved, such as on the page with several charts. */
  moveNames?: FigureEditor['moveNames'];
  uploadData: () => void;
  /** The way to larger text in this chart. Undefined when there is none. */
  enlargeText?: FixAction;
}

export interface FigureContext extends Pick<FigureEditor, 'isExample' | 'headers'> {
  rowCount: number;
  /** In millimetres. */
  width: number;
  /** The journal decides how small a text may be. */
  journalPreset: string;
}

/** "log2FoldChange" and "tumor_size" are names for a computer. "age" and "mRNA" are also names for a reader. */
export const isRawName = (name: string) => /_|[a-z]{2}[A-Z]/.test(name);

const listed = (names: string[]) => (names.length === 1 ? names[0] : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`);
const quoted = (text: string) => `"${text.length > 40 ? `${text.slice(0, 40)}…` : text}"`;

function checkData({ message }: DrawingFacts, { isExample }: FigureContext, tools: FixTools): Check[] {
  return [
    ...(isExample ? [{
      id: 'example', name: 'Use your own data', isOk: false, text: 'This figure shows example data. Nobody measured these values.',
      actions: [{ label: 'Upload your data', run: tools.uploadData }],
    }] : []),
    ...(message ? [{
      id: 'columns', name: 'Complete the chart', isOk: false, text: message,
      actions: [{ label: 'Open the data settings', run: () => tools.showPart('data') }],
    }] : []),
  ];
}

function checkLeftOut({ notes, markCount }: DrawingFacts, { rowCount }: FigureContext, { showLeftOut }: FixTools): Check[] {
  const count = markCount > 0 ? rowCount - markCount : 0;
  // The limits of an axis can hide a value. The note about that is written in lib/charts/value-axis.ts.
  const isSaid = notes.some((note) => note.includes('left out') || /outside the [xy] axis/.test(note));
  if (count <= 0) return isSaid ? [{ id: 'rows', name: 'Rows without a mark', isOk: true, text: 'The figure says what is left out.' }] : [];
  const rows = count === 1 ? '1 row is' : `${count} rows are`;
  return [{
    id: 'rows', name: 'Rows without a mark', isOk: isSaid,
    text: `${rows} not in the figure, and the figure ${isSaid ? 'says so' : 'does not say so'}.`,
    actions: [{ label: 'Show the rows', run: showLeftOut }],
  }];
}

function checkNames({ covering, hasNames, markCount }: DrawingFacts, { moveNames }: FixTools): Check[] {
  if (!hasNames) return [];
  // A box or a mean stands for many rows and is not measured, so nothing is said about it.
  const things = markCount > 0 ? 'a mark or another text' : 'another text';
  const moves = covering.flatMap(({ move }) => move ?? []);
  return [{
    id: 'names', name: 'Keep names readable', isOk: covering.length === 0, spot: covering[0]?.spot,
    text: covering.length === 0
      ? `No name covers ${things}.`
      : `${listed(covering.map(({ text }) => text))} ${covering.length === 1 ? 'covers' : 'cover'} ${things}.${moveNames ? ' You can also drag a name.' : ''}`,
    actions: moveNames && moves.length > 0 ? [{ label: 'Find a free place', run: () => moveNames(moves) }] : [],
  }];
}

function checkAxisTitles({ axisTitles }: DrawingFacts, { headers }: FigureContext, { writeAxisTitle, setAxisTitle }: FixTools): Check[] {
  return axisTitles.filter(({ text }) => headers.includes(text) && isRawName(text)).map(({ axis, text, spot }) => {
    const readable = readableAxisName(text);
    return {
      id: `axis-${axis}`, name: 'Name the axis for readers', isOk: false, spot,
      text: `${quoted(text)} is the name of a column, not a name with a unit.`,
      actions: [
        ...(readable && setAxisTitle ? [{ label: `Use “${readable}”`, run: () => setAxisTitle(axis, readable) }] : []),
        { label: 'Write a name', run: () => writeAxisTitle(axis) },
      ],
    };
  });
}

function checkTexts({ smallestText, cutOff }: DrawingFacts, { journalPreset }: FigureContext, { showPart, enlargeText }: FixTools): Check[] {
  if (!smallestText) return [];
  const { spot } = smallestText;
  const limit = textLimit(journalPreset);
  // A browser rounds the width of the drawing, so 8 pt can be measured as 7.997 pt.
  const measured = smallestText.points + 0.005;
  // Rounded down, so that 4.96 does not look like enough.
  const points = Math.floor(measured * 10) / 10;
  return [
    {
      id: 'cut-off', name: 'Keep texts on the page', isOk: cutOff.length === 0, spot: cutOff[0]?.spot,
      text: cutOff.length === 0
        ? 'No text is cut off at the edge.'
        : `${quoted(cutOff[0].text)}${cutOff.length > 1 ? ` and ${cutOff.length - 1} more` : ''} ${cutOff.length > 1 ? 'are' : 'is'} cut off at the edge.`,
      actions: [{ label: 'Open the margins', run: () => showPart('margins') }],
    },
    {
      id: 'text-size', name: 'Text size', isOk: measured >= limit.points, spot,
      text: `The smallest text is ${points.toFixed(1)} pt. The limit of ${limit.journals} is ${limit.points} pt.`,
      actions: enlargeText && [enlargeText],
    },
  ];
}

/** The widths that journals use are near 85, 115 and 180 mm. */
export const columnsOf = (width: number) => (width > 130 ? 'two columns' : width > 100 ? 'one and a half columns' : 'one column');

/** Checks a figure before it goes to a journal. The checks that are not passed come with a way to repair them. */
export function checkFigure(facts: DrawingFacts, context: FigureContext, tools: FixTools): Check[] {
  return [
    ...checkData(facts, context, tools),
    ...(facts.message ? [] : [
      ...checkLeftOut(facts, context, tools),
      ...checkNames(facts, tools),
      ...checkAxisTitles(facts, context, tools),
      ...checkTexts(facts, context, tools),
    ]),
    { id: 'width', name: 'Width', isOk: true, text: `${context.width} mm, ${columnsOf(context.width)}` },
  ];
}
