/** The path from a line of a panel to a place in the figure. On a small screen the panel stands below the figure. */
export function threadPath(line: DOMRect, panel: DOMRect, target: DOMRect): string {
  const [targetX, targetY] = [(target.left + target.right) / 2, (target.top + target.bottom) / 2];
  if (panel.top > target.bottom) return `M${panel.width / 2} ${panel.top} L${targetX} ${target.bottom}`;
  const isLeft = panel.left < target.left;
  const [startX, endX] = isLeft ? [panel.right, target.left] : [panel.left, target.right];
  const lineY = (line.top + line.bottom) / 2;
  const middle = (startX + endX) / 2;
  return `M${startX} ${lineY} C${middle} ${lineY} ${middle} ${targetY} ${endX} ${targetY}`;
}
