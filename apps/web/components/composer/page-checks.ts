import { checkFigure, columnsOf, type Check, type FixAction, type FixTools } from "@/components/fixes/checks";
import { readDrawing, type DrawingFacts, type Spot } from "@/components/fixes/read-drawing";
import { pxToMm } from "@/lib/charts/resolve-dimensions";
import { findChartSvg } from "@/lib/export/svg-file";
import type { CompositePanelSlot } from "@/lib/figures/types";
import type { PaperFigure } from "@/lib/papers/paper";
import { LOST_CHART, type FigureLayout } from "./composition";
import type { SlotLayoutBox } from "@/lib/papers/layout-math";
import { findUnexplainedMarks } from "./mark-explanations";

/** What was measured in the drawing of one panel. */
export interface PanelReading {
  panel: CompositePanelSlot;
  slot: SlotLayoutBox;
  facts: DrawingFacts;
  unexplained: { name: string; sentence: string; spot: Spot }[];
}

/** The text of the caption that belongs to a panel. */
const captionOf = ({ captionIntroduction }: Pick<PaperFigure, "captionIntroduction">, { captionNote, title }: CompositePanelSlot) =>
  `${captionIntroduction} ${captionNote || title || ""}`;

function readPanel(svg: SVGSVGElement, panel: CompositePanelSlot, slot: SlotLayoutBox, figure: PaperFigure): PanelReading {
  const paper = svg.getBoundingClientRect();
  const shown = paper.width / slot.width || 1;
  const spotOf = (element: Element): Spot => {
    const { left, width, top } = element.getBoundingClientRect();
    return { x: (left + width / 2 - paper.left) / shown, y: (top - paper.top) / shown, side: "above" };
  };
  return {
    panel, slot,
    facts: readDrawing(svg, slot.width),
    unexplained: findUnexplainedMarks(svg, panel, captionOf(figure, panel)).map(({ element, ...mark }) => ({ ...mark, spot: spotOf(element) })),
  };
}

/** Measures every panel. Null while a chart is not drawn yet. */
export function readPage(canvas: HTMLElement, { slots, visiblePanels }: FigureLayout, figure: PaperFigure): PanelReading[] | null {
  const readings: PanelReading[] = [];
  for (const panel of visiblePanels) {
    const slot = slots.find(({ slotIndex }) => slotIndex === panel.slotIndex)!;
    const svg = findChartSvg(canvas.querySelector(`[data-slot-index="${panel.slotIndex}"]`)!);
    if (svg) readings.push(readPanel(svg, panel, slot, figure));
    // Nobody has to wait for a chart without any row, because it draws nothing.
    else if (panel.data.length > 0) return null;
  }
  return readings;
}

export interface PageTools {
  openPanel: (panel: CompositePanelSlot) => void;
  /** Opens the window that puts a chart into a slot. */
  assign: (slotIndex: number) => void;
  setCaptionNote: (panelId: string, note: string) => void;
}

/** The repairs of a single chart are in the editor, so on the page each of them leads there. */
const NO_TOOLS: FixTools = { showPart: () => {}, writeAxisTitle: () => {}, showLeftOut: () => {}, uploadData: () => {} };

/** Moves a spot from the drawing of a panel to the whole figure. */
const onPage = (spot: Spot | undefined, { x, y }: SlotLayoutBox) => spot && { ...spot, x: spot.x + x, y: spot.y + y };

const withStop = (text: string) => (/[.!?]$/.test(text.trim()) ? text.trim() : `${text.trim()}.`);

function checkCaption({ panel, slot, unexplained }: PanelReading, { setCaptionNote }: PageTools): Check {
  const { id, letter, title, captionNote } = panel;
  const names = unexplained.map(({ name }) => name).join(" and ");
  const sentences = unexplained.map(({ sentence }) => sentence).join(" ");
  const isOk = unexplained.length === 0;
  return {
    id: "caption", name: "Caption", isOk, spot: onPage(unexplained[0]?.spot, slot),
    text: isOk ? "The caption explains every kind of mark." : `The caption does not explain ${names}. It could say: “${sentences}”`,
    actions: [{ label: "Add this to the caption", run: () => setCaptionNote(id, `${withStop(captionNote || title || `Panel ${letter}`)} ${sentences}`) }],
  };
}

/** The checks of one panel. An example has to be replaced, so its other checks would only be in the way. */
function checkPanel(reading: PanelReading, journalPreset: string, tools: PageTools): Check[] {
  const { panel, slot, facts } = reading;
  const { id, letter, slotIndex, isExample = false, data } = panel;
  const checks = checkFigure(facts, { isExample, headers: Object.keys(data[0]), rowCount: data.length, width: Math.round(pxToMm(slot.width)), journalPreset }, NO_TOOLS)
    .filter((check) => check.id !== "width" && (!isExample || check.id === "example"));
  const actions: FixAction[] = isExample
    ? [{ label: "Choose your own chart", run: () => tools.assign(slotIndex) }]
    : [{ label: `Open panel ${letter}`, run: () => tools.openPanel(panel) }];
  const chartChecks = checks.map((check) => ({ ...check, spot: onPage(check.spot, slot), actions }));
  return [...chartChecks, ...(isExample || facts.message ? [] : [checkCaption(reading, tools)])].map((check) =>
    check.isOk ? check : { ...check, id: `${check.id} ${id}`, name: `Panel ${letter}: ${check.name.toLowerCase()}` }
  );
}

/** Says a passed check once for all panels. */
function joinPassed(passed: { letter: string; check: Check }[], panelCount: number): Check[] {
  const ids = [...new Set(passed.map(({ check }) => check.id))];
  return ids.map((id) => {
    const same = passed.filter(({ check }) => check.id === id);
    const isSaidOnce = same.length === panelCount && new Set(same.map(({ check }) => check.text)).size === 1;
    const text = isSaidOnce ? same[0].check.text : same.map(({ letter, check }) => `${letter}: ${check.text}`).join(" ");
    return { id: `passed ${id}`, name: same[0].check.name, isOk: true, text };
  });
}

function checkSlots({ slots, visiblePanels, lostSlots, waitingSlots }: FigureLayout, { assign }: PageTools): Check[] {
  const filled = new Set([...visiblePanels.map(({ slotIndex }) => slotIndex), ...waitingSlots]);
  return slots.filter(({ slotIndex }) => !filled.has(slotIndex)).map((slot) => ({
    id: `slot ${slot.slotIndex}`, name: `Panel ${slot.defaultLetter}: choose a chart`, isOk: false,
    text: lostSlots.includes(slot.slotIndex) ? LOST_CHART : "This place is empty.",
    spot: { x: slot.x + slot.width / 2, y: slot.y + 30, side: "above" },
    actions: [{ label: "Choose a chart", run: () => assign(slot.slotIndex) }],
  }));
}

/** A chart without any row draws nothing, so there is nothing to measure. */
function checkRows({ slots, visiblePanels }: FigureLayout, { openPanel }: PageTools): Check[] {
  return visiblePanels.filter(({ data }) => data.length === 0).map((panel) => {
    const { x, y, width } = slots.find(({ slotIndex }) => slotIndex === panel.slotIndex)!;
    return {
      id: `rows ${panel.id}`, name: `Panel ${panel.letter}: add data`, isOk: false, text: "The table of this chart has no rows.",
      spot: { x: x + width / 2, y: y + 30, side: "above" },
      actions: [{ label: `Open panel ${panel.letter}`, run: () => openPanel(panel) }],
    };
  });
}

/** Checks a whole figure of a paper: its empty places, every panel, and the caption. */
export function checkPage(readings: PanelReading[], layout: FigureLayout, tools: PageTools): Check[] {
  const checks = readings.flatMap((reading) => checkPanel(reading, layout.journalPreset, tools).map((check) => ({ letter: reading.panel.letter, check })));
  const width = Math.round(pxToMm(layout.canvasWidth));
  return [
    ...checkSlots(layout, tools),
    ...checkRows(layout, tools),
    ...checks.filter(({ check }) => !check.isOk).map(({ check }) => check),
    ...joinPassed(checks.filter(({ check }) => check.isOk), readings.length),
    { id: "width", name: "Width", isOk: true, text: `${width} mm, ${columnsOf(width)}` },
  ];
}
