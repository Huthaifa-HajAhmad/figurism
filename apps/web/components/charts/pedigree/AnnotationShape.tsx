import React, { memo } from "react";
import { BODY_FONT } from "@/lib/charts/fonts";
import type { PedigreeAnnotation, PedigreeNode, CanvasConfig } from "./types";
import { DEFAULT_CANVAS_CONFIG, NODE_SIZE } from "./types";
import { computeLabelBelowHeight } from "./canvasUtils";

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

const PADDING_X = 7;
const PADDING_Y = 4;

/** A note with the place of its box. x and y are the top left corner. */
export interface PlacedNote {
  annotation: PedigreeAnnotation;
  fontSize: number;
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Finds the place of every note that is shown. Notes on the same side of a person stand next to each other. */
export function placeNotes(annotations: PedigreeAnnotation[], nodes: PedigreeNode[], config?: Partial<CanvasConfig>): PlacedNote[] {
  const cfg = { ...DEFAULT_CANVAS_CONFIG, ...config };
  const nodeById = new Map(nodes.map((node) => [node.id, node]));
  const countBySide = new Map<string, number>();

  return annotations.flatMap((annotation) => {
    const side = `${annotation.nodeId}|${annotation.position}`;
    const stackIndex = countBySide.get(side) ?? 0;
    if (annotation.nodeId) countBySide.set(side, stackIndex + 1);

    const node = nodeById.get(annotation.nodeId);
    if (annotation.hidden || (annotation.nodeId && !node)) return [];
    const fontSize = annotation.fontSize || 12;
    const width = Math.max(24, annotation.text.length * fontSize * 0.62) + PADDING_X * 2;
    const height = fontSize + PADDING_Y * 2;
    const box = { annotation, fontSize, width, height };
    if (!node) return [{ ...box, x: (annotation.x ?? 0) - width / 2, y: (annotation.y ?? 0) - height / 2 }];

    const labelHeight = computeLabelBelowHeight(node, undefined, cfg);
    const { dx, dy } = getAnnotationBaseOffset(annotation.position, width, height, cfg.nodeSize, stackIndex, labelHeight);
    return [{ ...box, x: node.x + dx + (annotation.offsetX ?? 0), y: node.y + dy + (annotation.offsetY ?? 0) }];
  });
}

export const AnnotationLayer = memo(function AnnotationLayer({ notes, config }: { notes: PlacedNote[]; config?: Partial<CanvasConfig> }) {
  const cfg = { ...DEFAULT_CANVAS_CONFIG, ...config };
  return (
    <g>
      {notes.map(({ annotation, fontSize, x, y, width, height }) => (
        <g key={annotation.id}>
          <rect x={x} y={y} width={width} height={height} rx={3} fill="transparent" stroke="none" />
          <text
            x={x + PADDING_X}
            y={y + PADDING_Y + fontSize * 0.78}
            fontSize={fontSize}
            fill={annotation.color || "#1F2937"}
            style={{
              fontFamily: BODY_FONT,
              userSelect: "none",
              pointerEvents: "none",
              fontWeight: annotation.bold ?? cfg.annBold ? 600 : 400,
              fontStyle: annotation.italic ? "italic" : "normal",
            }}
          >
            {annotation.uppercase ?? cfg.annUppercase ? annotation.text.toUpperCase() : annotation.text}
          </text>
        </g>
      ))}
    </g>
  );
});
