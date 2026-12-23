import React, { memo } from "react";
import type { PedigreeAnnotation, PedigreeNode, CanvasConfig } from "./types";
import { DEFAULT_CANVAS_CONFIG, NODE_SIZE } from "./types";

export function getAnnotationBaseOffset(
  position: "above" | "below" | "left" | "right",
  boxW: number,
  boxH: number,
  nodeSize: number = NODE_SIZE,
  stackIndex: number = 0,
  labelBelowHeight: number = 0
): { dx: number; dy: number } {
  const gap = 4;
  const S = nodeSize;
  const stackOffset = stackIndex * (boxH + gap);

  switch (position) {
    case "above":
      return {
        dx: -boxW / 2,
        dy: -S / 2 - gap - boxH - stackOffset,
      };
    case "below":
      return {
        dx: -boxW / 2,
        dy: S / 2 + gap + labelBelowHeight + stackOffset,
      };
    case "left":
      return {
        dx: -S / 2 - gap - boxW - stackOffset,
        dy: -boxH / 2,
      };
    case "right":
      return {
        dx: S / 2 + gap + stackOffset,
        dy: -boxH / 2,
      };
    default:
      return { dx: 0, dy: 0 };
  }
}

interface AnnotationLayerProps {
  annotations: PedigreeAnnotation[];
  nodes: PedigreeNode[];
  config?: Partial<CanvasConfig>;
}

export const AnnotationLayer = memo(function AnnotationLayer({
  annotations,
  nodes,
  config,
}: AnnotationLayerProps) {
  const cfg = { ...DEFAULT_CANVAS_CONFIG, ...config };
  const nodeById = new Map<string, PedigreeNode>();
  for (const n of nodes) nodeById.set(n.id, n);

  const stackIndexById = new Map<string, number>();
  const grouped = new Map<string, string[]>();
  for (const a of annotations) {
    if (!a.nodeId) continue;
    const key = `${a.nodeId}|${a.position}`;
    if (!grouped.has(key)) grouped.set(key, []);
    grouped.get(key)!.push(a.id);
  }
  for (const ids of grouped.values()) {
    ids.forEach((id, idx) => stackIndexById.set(id, idx));
  }

  return (
    <g>
      {annotations.map((ann) => {
        if (ann.hidden) return null;
        const isFree = !ann.nodeId;
        const node = isFree ? null : nodeById.get(ann.nodeId);
        if (!isFree && !node) return null;

        const fs = ann.fontSize || 12;
        const charW = fs * 0.62;
        const textW = Math.max(24, ann.text.length * charW);
        const padX = 7;
        const padY = 4;
        const boxW = textW + padX * 2;
        const boxH = fs + padY * 2;

        let bx = 0;
        let by = 0;

        if (isFree) {
          bx = (ann.x ?? 0) - boxW / 2;
          by = (ann.y ?? 0) - boxH / 2;
        } else if (node) {
          const stackIndex = stackIndexById.get(ann.id) ?? 0;
          let labelBelowHeight = 0;
          if (node.label) labelBelowHeight = 14;
          if (node.age) labelBelowHeight += 11;
          if (node.condition) labelBelowHeight += 11;

          const offset = getAnnotationBaseOffset(
            ann.position,
            boxW,
            boxH,
            cfg.nodeSize,
            stackIndex,
            labelBelowHeight
          );
          bx = node.x + offset.dx + (ann.offsetX ?? 0);
          by = node.y + offset.dy + (ann.offsetY ?? 0);
        }

        const isBold = ann.bold ?? cfg.annBold;
        const isUppercase = ann.uppercase ?? cfg.annUppercase;
        const isItalic = ann.italic ?? false;
        const text = isUppercase ? ann.text.toUpperCase() : ann.text;

        return (
          <g key={ann.id}>
            <rect x={bx} y={by} width={boxW} height={boxH} rx={3} fill="transparent" stroke="none" />
            <text
              x={bx + padX}
              y={by + padY + fs * 0.78}
              fontSize={fs}
              fill={ann.color || "#1F2937"}
              style={{
                fontFamily: cfg.annFontFamily || "Inter, sans-serif",
                userSelect: "none",
                pointerEvents: "none",
                fontWeight: isBold ? 600 : 400,
                fontStyle: isItalic ? "italic" : "normal",
              }}
            >
              {text}
            </text>
          </g>
        );
      })}
    </g>
  );
});
