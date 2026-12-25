import React from "react";
import { BODY_FONT } from "@/lib/charts/fonts";
import { noteLines, type PlacedNote } from "./notes";
import type { CanvasConfig } from "@/lib/pedigree/types";

/** The notes next to the people. Notes above and below a symbol have a white background, because lines run behind them. */
export function NoteLayer({ notes, config }: { notes: PlacedNote[]; config: CanvasConfig }) {
  return (
    <g className="pedigree-notes">
      {notes.map((note) => {
        const { annotation, lines, fontSize, x, y, width, height } = note;
        const first = noteLines(note);
        const isOnLine = Boolean(annotation.nodeId) && (annotation.position === "above" || annotation.position === "below");
        return (
          <g key={annotation.id}>
            {isOnLine && <rect x={x} y={y} width={width} height={height} fill="#FFFFFF" />}
            <text
              fontFamily={BODY_FONT}
              fontSize={fontSize}
              fontWeight={annotation.bold ?? config.annBold ? 600 : 400}
              fontStyle={annotation.italic ? "italic" : "normal"}
              fill={annotation.color || "#1F2937"}
              style={{ userSelect: "none", pointerEvents: "none" }}
            >
              {lines.map((line, index) => (
                <tspan key={index} x={x + first.x} y={y + first.y + index * first.step}>{line}</tspan>
              ))}
            </text>
          </g>
        );
      })}
    </g>
  );
}
