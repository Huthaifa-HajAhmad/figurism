import React from "react";
import { BODY_FONT } from "@/lib/charts/fonts";
import { connectMark } from "../row-marks";
import { layoutLabels, type PersonLabel } from "./person-labels";
import { PersonMarks } from "./PersonMarks";
import { PersonSymbol } from "./PersonSymbol";
import type { CanvasConfig, PedigreeNode } from "./types";

/** The symbol of a stillbirth is smaller than the others. */
const STILLBIRTH_SIZE = 0.65;

const LABEL_LOOK: Record<PersonLabel["kind"], React.SVGAttributes<SVGTextElement>> = {
  name: { fontWeight: "600", fill: "#111827" },
  age: { fill: "#4B5563" },
  condition: { fill: "#4B5563", fontStyle: "italic" },
  genotype: {},
};

/** "+" and "/" of a genotype such as "+/-" get their own colours. */
function Genotype({ text, config }: { text: string; config: CanvasConfig }) {
  const colors: Record<string, string> = { "+": config.genotypeMutantColor, "/": config.genotypeSeparatorColor };
  return Array.from(text).map((letter, index) => (
    <tspan key={index} fill={colors[letter] ?? config.genotypeWildtypeColor} fontWeight={letter === "+" ? "bold" : "normal"}>
      {letter}
    </tspan>
  ));
}

function describePerson({ type, label, affected, carrier }: PedigreeNode): string {
  return `${type}${label ? `: ${label}` : ""}${affected ? " (affected)" : ""}${carrier ? " (carrier)" : ""}`;
}

interface NodeShapeProps {
  node: PedigreeNode;
  config: CanvasConfig;
  /** True when a line starts below this symbol and runs behind the labels. */
  hasLineBelow: boolean;
}

export function NodeShape({ node, config, hasLineBelow }: NodeShapeProps) {
  const size = config.nodeSize * (node.stillbirth ? STILLBIRTH_SIZE : 1);
  const { labels, height } = layoutLabels(node, config);
  const labelWidth = Math.max(0, ...labels.map(({ text }) => text.length)) * 6.3 * config.labelScale;
  return (
    <g
      ref={(mark) => { if (mark && node.row) connectMark(mark, node.row); }}
      role="img"
      aria-label={describePerson(node)}
      transform={`translate(${node.x}, ${node.y})`}
    >
      {/* White behind the labels keeps them readable on top of the line. */}
      {hasLineBelow && height > 0 && (
        <rect className="label-background" x={-labelWidth / 2} y={size / 2 + 3} width={labelWidth} height={height + 2} fill="#FFFFFF" />
      )}
      <PersonSymbol node={node} size={size} config={config} />
      <PersonMarks node={node} size={size} config={config} />
      {labels.map(({ kind, text, fontSize, y }) => (
        <text key={y} x={0} y={size / 2 + y} textAnchor="middle" fontFamily={BODY_FONT} fontSize={fontSize} style={{ userSelect: "none" }} {...LABEL_LOOK[kind]}>
          {kind === "genotype" ? <Genotype text={text} config={config} /> : text}
        </text>
      ))}
    </g>
  );
}
