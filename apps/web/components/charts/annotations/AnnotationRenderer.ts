import * as d3 from "d3";
import { BODY_FONT } from "@/lib/charts/fonts";
import { connectName } from "../movable-parts";
import { 
  FigureAnnotation, 
  SignificanceBracketAnnotation, 
  CalloutPinAnnotation, 
  TextLabelAnnotation, 
  RegionHighlightAnnotation 
} from "@/lib/figures/types";

export interface AnnotationRenderContext {
  xScale: any;
  yScale: any;
  innerWidth: number;
  innerHeight: number;
  data?: any[];
  xKey?: string;
  yKey?: string;
  labelKey?: string;
}

/**
 * Renders scientific annotations (significance brackets, callout pins, labels, regions)
 * into a dedicated <g class="figurism-annotations-layer"> group within the chart SVG.
 */
export function renderAnnotations(
  container: d3.Selection<SVGGElement, unknown, null, undefined>,
  annotations: FigureAnnotation[] | undefined,
  context: AnnotationRenderContext
) {
  if (!annotations || annotations.length === 0) return;

  // Clean or create dedicated annotations group
  container.selectAll(".figurism-annotations-layer").remove();
  const layer = container.append("g").attr("class", "figurism-annotations-layer");

  annotations.forEach((ann) => {
    switch (ann.type) {
      case "bracket":
        renderBracket(layer, ann, context);
        break;
      case "callout":
        renderCallout(layer, ann, context);
        break;
      case "text":
        renderText(layer, ann, context);
        break;
      case "region":
        renderRegion(layer, ann, context);
        break;
    }
  });
}

function renderBracket(
  layer: d3.Selection<SVGGElement, unknown, null, undefined>,
  ann: SignificanceBracketAnnotation,
  context: AnnotationRenderContext
) {
  const { xScale, innerHeight } = context;

  // Resolve X positions
  let x1: number | undefined;
  let x2: number | undefined;

  if (typeof xScale.bandwidth === "function") {
    const b = xScale.bandwidth() / 2;
    x1 = xScale(ann.group1) !== undefined ? xScale(ann.group1) + b : undefined;
    x2 = xScale(ann.group2) !== undefined ? xScale(ann.group2) + b : undefined;
  } else {
    x1 = xScale(ann.group1);
    x2 = xScale(ann.group2);
  }

  // A bracket makes a statistical claim about two groups. Without both groups there is nothing to claim.
  if (x1 === undefined || x2 === undefined || isNaN(x1) || isNaN(x2)) return;

  // Ensure x1 < x2 for proper bracket orientation
  const leftX = Math.min(x1, x2);
  const rightX = Math.max(x1, x2);

  // Y position (elevation above baseline/bars)
  const elevation = ann.yElevation ?? 30;
  const yPos = Math.max(22, Math.min(innerHeight - 20, innerHeight * 0.28 - elevation));
  const tickHeight = 6;
  const color = ann.color || "#1F2937";
  const fontSize = ann.fontSize || 12;

  const bracketGroup = layer.append("g").attr("class", "annotation-bracket");

  // Bracket path: downturn tick at left, horizontal span, downturn tick at right
  const pathD = `M ${leftX} ${yPos + tickHeight} L ${leftX} ${yPos} L ${rightX} ${yPos} L ${rightX} ${yPos + tickHeight}`;

  bracketGroup
    .append("path")
    .attr("d", pathD)
    .attr("fill", "none")
    .attr("stroke", color)
    .attr("stroke-width", 1.5)
    .attr("stroke-linecap", "round");

  // Centered significance label (e.g. "***", "p < 0.001")
  bracketGroup
    .append("text")
    .attr("x", (leftX + rightX) / 2)
    .attr("y", yPos - 4)
    .attr("text-anchor", "middle")
    .attr("font-family", BODY_FONT)
    .attr("font-size", fontSize)
    .attr("font-weight", "bold")
    .attr("fill", color)
    // The text alternative of the figure reads this, because the label alone does not name the groups.
    .attr("data-text", `${ann.group1} – ${ann.group2}: ${ann.label}`)
    .text(ann.label);
}

function renderCallout(
  layer: d3.Selection<SVGGElement, unknown, null, undefined>,
  ann: CalloutPinAnnotation,
  context: AnnotationRenderContext
) {
  const { xScale, yScale, data, xKey, yKey, labelKey } = context;

  let cx: number | undefined;
  let cy: number | undefined;
  let labelText = ann.customLabel || ann.featureId;

  // 1. Try finding row in data
  if (data && data.length > 0) {
    const row = data.find((d) => {
      if (labelKey && String(d[labelKey]) === String(ann.featureId)) return true;
      if (xKey && String(d[xKey]) === String(ann.featureId)) return true;
      return false;
    });

    if (row) {
      if (xKey && row[xKey] !== undefined) {
        const val = xScale(row[xKey]);
        if (val !== undefined) {
          cx = val + (typeof xScale.bandwidth === "function" ? xScale.bandwidth() / 2 : 0);
        }
      }
      if (yKey && row[yKey] !== undefined) {
        cy = yScale(row[yKey]);
      }
      if (!ann.customLabel && labelKey && row[labelKey]) {
        labelText = String(row[labelKey]);
      }
    }
  }

  // 2. Fall back to manual xVal / yVal
  if (cx === undefined && ann.xVal !== undefined) {
    const val = xScale(ann.xVal);
    if (val !== undefined) {
      cx = val + (typeof xScale.bandwidth === "function" ? xScale.bandwidth() / 2 : 0);
    }
  }
  if (cy === undefined && ann.yVal !== undefined) {
    cy = yScale(ann.yVal);
  }

  if (cx === undefined || cy === undefined || isNaN(cx) || isNaN(cy)) {
    return;
  }
  // The user can set the ends of an axis. A point outside is not drawn, so its pin would point at nothing.
  // One pixel of tolerance keeps a point that lies exactly on the edge.
  if (cx < -1 || cx > context.innerWidth + 1 || cy < -1 || cy > context.innerHeight + 1) return;

  const dx = ann.dx ?? 35;
  const dy = ann.dy ?? -35;
  const lx = cx + dx;
  const ly = cy + dy;
  const color = ann.color || "#0D7377";
  const fontSize = ann.fontSize || 11;

  const calloutGroup = layer.append("g").attr("class", "annotation-callout");

  // Anchor dot ring at point
  calloutGroup
    .append("circle")
    .attr("cx", cx)
    .attr("cy", cy)
    .attr("r", 3.5)
    .attr("fill", color)
    .attr("stroke", "#FFFFFF")
    .attr("stroke-width", 1.5);

  // Elbow leader line: (cx, cy) -> (midX, ly) -> (lx, ly)
  const elbowX = cx + dx * 0.45;
  const leaderD = `M ${cx} ${cy} L ${elbowX} ${ly} L ${lx} ${ly}`;

  calloutGroup
    .append("path")
    .attr("d", leaderD)
    .attr("fill", "none")
    .attr("stroke", "#6B7280")
    .attr("stroke-width", 1.2)
    .attr("stroke-linecap", "round");

  // Callout text badge
  const textAnchor = dx >= 0 ? "start" : "end";
  const textOffset = dx >= 0 ? 5 : -5;

  const name = calloutGroup
    .append("text")
    .attr("x", lx + textOffset)
    .attr("y", ly + 3.5)
    .attr("text-anchor", textAnchor)
    .attr("font-family", BODY_FONT)
    .attr("font-size", fontSize)
    .attr("font-weight", "600")
    .attr("fill", "#111827")
    .text(labelText);
  connectName(name, { owner: { pin: ann.id }, point: [cx, cy] });
}

function renderText(
  layer: d3.Selection<SVGGElement, unknown, null, undefined>,
  ann: TextLabelAnnotation,
  context: AnnotationRenderContext
) {
  const { innerWidth, innerHeight } = context;
  const x = (innerWidth * (ann.xPercent ?? 50)) / 100;
  const y = (innerHeight * (ann.yPercent ?? 50)) / 100;
  const fontSize = ann.fontSize || 12;
  const fontWeight = ann.fontWeight || "normal";
  const color = ann.color || "#1F2937";

  const textGroup = layer.append("g").attr("class", "annotation-text");

  if (ann.backgroundColor) {
    const approxWidth = ann.text.length * (fontSize * 0.55) + 12;
    const approxHeight = fontSize + 8;
    textGroup
      .append("rect")
      .attr("x", x - approxWidth / 2)
      .attr("y", y - approxHeight / 2 - 2)
      .attr("width", approxWidth)
      .attr("height", approxHeight)
      .attr("rx", 4)
      .attr("fill", ann.backgroundColor)
      .attr("opacity", 0.9);
  }

  textGroup
    .append("text")
    .attr("x", x)
    .attr("y", y + fontSize * 0.35)
    .attr("text-anchor", "middle")
    .attr("font-family", BODY_FONT)
    .attr("font-size", fontSize)
    .attr("font-weight", fontWeight)
    .attr("fill", color)
    .text(ann.text);
}

function renderRegion(
  layer: d3.Selection<SVGGElement, unknown, null, undefined>,
  ann: RegionHighlightAnnotation,
  context: AnnotationRenderContext
) {
  const { innerWidth, innerHeight } = context;
  const xMin = (innerWidth * (ann.xMinPercent ?? 0)) / 100;
  const xMax = (innerWidth * (ann.xMaxPercent ?? 100)) / 100;
  const yMin = (innerHeight * (ann.yMinPercent ?? 0)) / 100;
  const yMax = (innerHeight * (ann.yMaxPercent ?? 100)) / 100;

  const w = Math.max(0, xMax - xMin);
  const h = Math.max(0, yMax - yMin);
  const fillColor = ann.fillColor || "#0D7377";
  const fillOpacity = ann.fillOpacity ?? 0.08;

  const regionGroup = layer.append("g").attr("class", "annotation-region");

  regionGroup
    .append("rect")
    .attr("x", xMin)
    .attr("y", yMin)
    .attr("width", w)
    .attr("height", h)
    .attr("fill", fillColor)
    .attr("fill-opacity", fillOpacity)
    .attr("stroke", fillColor)
    .attr("stroke-opacity", 0.4)
    .attr("stroke-dasharray", "4,4")
    .attr("rx", 3);

  if (ann.label) {
    regionGroup
      .append("text")
      .attr("x", xMin + 8)
      .attr("y", yMin + 16)
      .attr("font-family", BODY_FONT)
      .attr("font-size", 10)
      .attr("font-weight", "600")
      .attr("fill", fillColor)
      .text(ann.label);
  }
}
