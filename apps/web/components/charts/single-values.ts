import { spreadPoints } from "@/lib/charts/spread-points";
import type { Frame } from "./chart-frame";

/** Smaller points leave more of a large group visible. */
const radiusFor = (count: number) => (count > 100 ? 1.5 : 2.5);

/** Draws one point for every value of a group. The points are half transparent, so that the marks below stay visible. */
export function drawSingleValues(g: Frame["g"], values: number[], y: (value: number) => number, center: number, width: number) {
  const radius = radiusFor(values.length);
  const heights = values.map(y);
  const offsets = spreadPoints(heights, radius, width);
  const points = g.append("g").attr("class", "single-values");
  values.forEach((_value, i) => {
    points.append("circle")
      .attr("class", "single-value")
      .attr("cx", center + offsets[i])
      .attr("cy", heights[i])
      .attr("r", radius)
      .attr("fill", "#FFFFFF")
      .attr("fill-opacity", 0.55)
      .attr("stroke", "#111827")
      .attr("stroke-width", radius / 3);
  });
}
