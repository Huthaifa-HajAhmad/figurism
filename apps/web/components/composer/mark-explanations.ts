import { hasXCutoff } from "@/components/editor/chart-kind";
import { findVolcanoColumns, readGenes } from "@/lib/charts/volcano";
import type { CompositePanelSlot } from "@/lib/figures/types";

/** A kind of mark that a reader cannot understand without an explanation. */
interface MarkKind {
  /** The class that the chart gives to these marks. */
  selector: string;
  /** What the mark is called in the list of fixes. */
  name: string;
  /** A caption that contains one of these words explains the mark. */
  words: RegExp;
  /** A sentence for the caption. It says only what the chart really draws. */
  explain: (panel: CompositePanelSlot, svg: Element) => string;
}

const rounded = (value: number) => String(Number(value.toPrecision(2)));

function explainVolcanoLimits({ data, styles, columnMappings }: CompositePanelSlot): string {
  const change = rounded(Math.abs(styles.thresholdX ?? 1));
  const height = styles.thresholdY ?? -Math.log10(0.05);
  // The chart decides with the same functions what its vertical axis shows.
  const { x, y, label } = findVolcanoColumns(data, columnMappings);
  const genes = x && y ? readGenes(data, { x, y, label }, styles.foldChangeKind) : undefined;
  const significance = genes?.isPValue ? `${y} = ${rounded(10 ** -height)}` : `${rounded(height)} on the vertical axis`;
  return `Dashed lines: log2 fold changes of −${change} and ${change}, and ${significance}. Colored points lie beyond both limits.`;
}

function explainLimits(panel: CompositePanelSlot): string {
  const { templateId, styles: { thresholdX, thresholdY } } = panel;
  if (templateId === "volcano-plot") return explainVolcanoLimits(panel);
  if (templateId === "manhattan-plot") return thresholdY ? `Line: p = ${rounded(10 ** -thresholdY)}.` : "Lines: p = 1e-5 and p = 5e-8.";
  const places = [
    ...(thresholdY === undefined ? [] : [`${rounded(thresholdY)} on the vertical axis`]),
    ...(thresholdX === undefined || !hasXCutoff(templateId) ? [] : [`${rounded(thresholdX)} on the horizontal axis`]),
  ];
  return `${places.length > 1 ? "Lines" : "Line"}: ${places.join(" and ")}.`;
}

const MARK_KINDS: MarkKind[] = [
  {
    selector: ".box", name: "the boxes", words: /median/i,
    explain: () => "Boxes show the median and the quartiles; whiskers reach the most extreme values within 1.5 times the interquartile range.",
  },
  { selector: ".outlier", name: "the circles", words: /outlier|circle|beyond the whisker/i, explain: () => "Circles are values beyond the whiskers." },
  {
    selector: ".violin", name: "the shapes", words: /median/i,
    explain: ({ styles }) => `Shapes show the distribution of the values, ${styles.showPoints
      ? "the thick line is the median, and the dashed lines are the first and the third quartile"
      : "the white dot is the median, and the black bar reaches from the first to the third quartile"}.`,
  },
  {
    selector: ".small-group-point", name: "the single points", words: /fewer than|single (point|value)|each point/i,
    explain: () => "Groups with fewer than three values, or with equal values only, are drawn as single points.",
  },
  { selector: ".single-value", name: "the small circles", words: /(one|single|each|every|individual) (point|value|circle)/i, explain: () => "Every small circle is one value." },
  { selector: ".censored", name: "the + marks", words: /censor/i, explain: () => "Plus signs mark censored patients." },
  { selector: ".median-line", name: "the dashed lines", words: /median/i, explain: () => "Dashed lines mark the median survival." },
  { selector: ".interval", name: "the squares and lines", words: /interval|limits?\b/i, explain: () => "Squares show the effect, and lines reach from its lower to its upper limit." },
  { selector: ".no-effect", name: "the dashed line", words: /no effect|dashed/i, explain: () => "The dashed line marks no effect." },
  {
    selector: ".enrichment-dot", name: "the dots", words: /(size|colou?r)s? of (the|a|each) dots?|dot (size|colou?r)/i,
    explain: ({ columnMappings: { size, significance } }, svg) => {
      const parts = [size && `the size of a dot shows "${size}"`, significance && svg.querySelector(".color-legend") && `the color of a dot shows "${significance}"`].filter(Boolean);
      return parts.length > 0 ? `Each dot is one pathway; ${parts.join(", and ")}.` : "Each dot is one pathway; the size of the dots has no meaning.";
    },
  },
  {
    selector: ".alteration", name: "the columns", words: /(column|bar) is (one|a|an) |one (column|bar) for (each|every)/i,
    explain: () => "Each column is one sample, and the color shows the kind of change.",
  },
  {
    selector: ".overlap-bar", name: "the bars and dots", words: /exactly|combination|intersection|overlap of/i,
    explain: ({ columnMappings: { item } }) =>
      `Each bar above the dots counts the entries${item ? ` of "${item}"` : ""} that are in exactly the lists with dark dots; the bars on the right show the size of each list.`,
  },
  { selector: ".chance-line", name: "the diagonal line", words: /chance|diagonal|random/i, explain: () => "The dashed diagonal shows a test that is no better than chance." },
  { selector: ".threshold", name: "the limit lines", words: /dashed|threshold|cut-?off|limit|\blines?:/i, explain: explainLimits },
];

export interface UnexplainedMark {
  name: string;
  sentence: string;
  /** The first mark of this kind in the drawing. */
  element: Element;
}

/** The marks of a chart that the caption of its panel does not explain. */
export function findUnexplainedMarks(svg: Element, panel: CompositePanelSlot, caption: string): UnexplainedMark[] {
  return MARK_KINDS.flatMap(({ selector, name, words, explain }) => {
    const element = svg.querySelector(selector);
    return element && !words.test(caption) ? [{ name, sentence: explain(panel, svg), element }] : [];
  });
}
