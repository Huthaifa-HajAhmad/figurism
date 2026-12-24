import React, { memo } from "react";
import { BODY_FONT } from "@/lib/charts/fonts";
import type { PedigreeNode, CanvasConfig } from "./types";
import { DEFAULT_CANVAS_CONFIG } from "./types";
import { connectMark } from "../row-marks";
import { computeLabelBelowHeight } from "./canvasUtils";

export function getQuadrantsForStyle(style?: string): [boolean, boolean, boolean, boolean] {
  if (!style) return [false, false, false, false];
  if (style === "quadrant" || style === "q1") return [true, false, false, false];
  if (style === "q2") return [false, true, false, false];
  if (style === "q3") return [false, false, true, false];
  if (style === "q4") return [false, false, false, true];
  if (style === "left-half" || style === "q2,q3") return [false, true, true, false];
  if (style === "right-half" || style === "q1,q4") return [true, false, false, true];
  if (style === "top-half" || style === "q1,q2") return [true, true, false, false];
  if (style === "bottom-half" || style === "q3,q4") return [false, false, true, true];
  if (style === "solid" || style === "q1,q2,q3,q4") return [true, true, true, true];
  
  const parts = style.split(",");
  return [
    parts.includes("q1"),
    parts.includes("q2"),
    parts.includes("q3"),
    parts.includes("q4")
  ];
}

interface NodeShapeProps {
  node: PedigreeNode;
  config?: Partial<CanvasConfig>;
  autoLabel?: string;
  renderOffsetY?: number;
  scaleFactor?: number;
  /** True when the line to the children starts below this symbol and runs behind the labels. */
  isSingleParent?: boolean;
}

export const NodeShape = memo(function NodeShape({
  node,
  config,
  autoLabel,
  renderOffsetY = 0,
  scaleFactor = 1,
  isSingleParent = false,
}: NodeShapeProps) {
  const cfg = { ...DEFAULT_CANVAS_CONFIG, ...config };

  const stroke = cfg.nodeStrokeColor || "#111827";
  const fillShadingColor = node.color || stroke;
  const sStyle = node.shading || (node.affected ? "solid" : "none");

  const fill = sStyle === "solid"
    ? fillShadingColor
    : sStyle === "striped"
    ? "url(#shading-striped)"
    : sStyle === "cross-hatched"
    ? "url(#shading-cross-hatched)"
    : sStyle === "dots"
    ? "url(#shading-dots)"
    : (node.color2 && ["left-half", "right-half", "top-half", "bottom-half", "quadrant"].includes(sStyle))
    ? node.color2
    : node.carrier
    ? "rgba(13, 115, 119, 0.12)"
    : "#FFFFFF";

  const isStillbirth = !!node.stillbirth;
  const scale = isStillbirth ? 0.65 : 1.0;
  const S = cfg.nodeSize * scale;
  const strokeWidth = cfg.edgeWidthNormal;
  const carrierR = cfg.carrierDotRadius;

  const labels = [autoLabel || node.label, node.age, node.condition?.slice(0, 20), node.genotype, node.genotype2, ...(node.additionalGenotypes || [])];
  const labelWidth = Math.max(...labels.map((text) => text?.length ?? 0)) * 6.3 * scaleFactor;
  const labelHeight = computeLabelBelowHeight(node, autoLabel, cfg);

  const renderShadingOverlay = () => {
    if (sStyle === "none" || sStyle === "solid" || sStyle === "striped" || sStyle === "cross-hatched" || sStyle === "dots") {
      return null;
    }
    const [q1, q2, q3, q4] = getQuadrantsForStyle(sStyle);
    if (!q1 && !q2 && !q3 && !q4) return null;

    const elements: React.ReactNode[] = [];
    const R = S / 2;

    if (node.type === "male") {
      if (q1) elements.push(<rect key="q1" x={0} y={-R} width={R} height={R} fill={node.colorQ1 || fillShadingColor} pointerEvents="none" />);
      if (q2) elements.push(<rect key="q2" x={-R} y={-R} width={R} height={R} fill={node.colorQ2 || fillShadingColor} pointerEvents="none" />);
      if (q3) elements.push(<rect key="q3" x={-R} y={0} width={R} height={R} fill={node.colorQ3 || fillShadingColor} pointerEvents="none" />);
      if (q4) elements.push(<rect key="q4" x={0} y={0} width={R} height={R} fill={node.colorQ4 || fillShadingColor} pointerEvents="none" />);
    } else if (node.type === "female") {
      if (q1) elements.push(<path key="q1" d={`M 0 0 L 0 ${-R} A ${R} ${R} 0 0 1 ${R} 0 Z`} fill={node.colorQ1 || fillShadingColor} pointerEvents="none" />);
      if (q2) elements.push(<path key="q2" d={`M 0 0 L ${-R} 0 A ${R} ${R} 0 0 1 0 ${-R} Z`} fill={node.colorQ2 || fillShadingColor} pointerEvents="none" />);
      if (q3) elements.push(<path key="q3" d={`M 0 0 L 0 ${R} A ${R} ${R} 0 0 1 ${-R} 0 Z`} fill={node.colorQ3 || fillShadingColor} pointerEvents="none" />);
      if (q4) elements.push(<path key="q4" d={`M 0 0 L ${R} 0 A ${R} ${R} 0 0 1 0 ${R} Z`} fill={node.colorQ4 || fillShadingColor} pointerEvents="none" />);
    } else if (node.type === "unknown" || node.type === "pregnancy") {
      if (q1) elements.push(<polygon key="q1" points={`0,0 0,${-R} ${R},0`} fill={node.colorQ1 || fillShadingColor} pointerEvents="none" />);
      if (q2) elements.push(<polygon key="q2" points={`0,0 ${-R},0 0,${-R}`} fill={node.colorQ2 || fillShadingColor} pointerEvents="none" />);
      if (q3) elements.push(<polygon key="q3" points={`0,0 0,${R} ${-R},0`} fill={node.colorQ3 || fillShadingColor} pointerEvents="none" />);
      if (q4) elements.push(<polygon key="q4" points={`0,0 ${R},0 0,${R}`} fill={node.colorQ4 || fillShadingColor} pointerEvents="none" />);
    }

    return <>{elements}</>;
  };

  return (
    <g
      ref={(mark) => { if (mark && node.row) connectMark(mark, node.row); }}
      role="img"
      aria-label={`${node.type}${node.label ? `: ${node.label}` : ""}${node.affected ? " (affected)" : ""}${node.carrier ? " (carrier)" : ""}`}
      transform={`translate(${node.x}, ${node.y + renderOffsetY})`}
    >
      {/* White behind the labels keeps them readable on top of the line */}
      {isSingleParent && labelHeight > 0 && (
        <rect className="label-background" x={-labelWidth / 2} y={S / 2 + 3} width={labelWidth} height={labelHeight + 2} fill="#FFFFFF" />
      )}

      {/* Node Shape by Type */}
      {node.type === "male" && (
        <>
          <rect x={-S / 2} y={-S / 2} width={S} height={S} fill={fill} rx={0} />
          {renderShadingOverlay()}
          <rect x={-S / 2} y={-S / 2} width={S} height={S} fill="none" stroke={stroke} strokeWidth={strokeWidth} rx={0} />
        </>
      )}
      {node.type === "female" && (
        <>
          <circle cx={0} cy={0} r={S / 2} fill={fill} />
          {renderShadingOverlay()}
          <circle cx={0} cy={0} r={S / 2} fill="none" stroke={stroke} strokeWidth={strokeWidth} />
        </>
      )}
      {node.type === "unknown" && (
        <>
          <polygon points={`0,${-S / 2} ${S / 2},0 0,${S / 2} ${-S / 2},0`} fill={fill} />
          {renderShadingOverlay()}
          <polygon points={`0,${-S / 2} ${S / 2},0 0,${S / 2} ${-S / 2},0`} fill="none" stroke={stroke} strokeWidth={strokeWidth} />
        </>
      )}
      {node.type === "pregnancy" && (
        <>
          <polygon points={`0,${-S / 2} ${S / 2},0 0,${S / 2} ${-S / 2},0`} fill={fill} />
          {renderShadingOverlay()}
          <polygon points={`0,${-S / 2} ${S / 2},0 0,${S / 2} ${-S / 2},0`} fill="none" stroke={stroke} strokeWidth={strokeWidth} />
          {!node.insideText && (
            <text x={0} y={0} textAnchor="middle" dominantBaseline="central" fontSize={9} fill={stroke} style={{ userSelect: "none", fontFamily: BODY_FONT }}>
              P
            </text>
          )}
        </>
      )}
      {node.type === "sab" && (
        <>
          <polygon points={`0,${-S * 0.36} ${-S * 0.38},${S * 0.26} ${S * 0.38},${S * 0.26}`} fill={fill} />
          {renderShadingOverlay()}
          <polygon points={`0,${-S * 0.36} ${-S * 0.38},${S * 0.26} ${S * 0.38},${S * 0.26}`} fill="none" stroke={stroke} strokeWidth={strokeWidth} />
        </>
      )}

      {/* Inside Shape Text (e.g. Sibling Number '3', '2') */}
      {node.insideText && (
        <text
          x={0}
          y={0}
          textAnchor="middle"
          dominantBaseline="central"
          fontSize={Math.max(12, S * 0.42)}
          fill={node.affected ? "#FFFFFF" : stroke}
          style={{ userSelect: "none", fontFamily: BODY_FONT, fontWeight: 700 }}
        >
          {node.insideText}
        </text>
      )}

      {/* Carrier Dot */}
      {node.carrier && !node.affected && (
        <circle cx={0} cy={0} r={carrierR} fill={stroke} opacity={0.9} />
      )}

      {/* Deceased Diagonal Slash */}
      {node.deceased && !isStillbirth && (
        <line
          x1={-S / 2 - 6 * scaleFactor}
          y1={S / 2 + 6 * scaleFactor}
          x2={S / 2 + 6 * scaleFactor}
          y2={-S / 2 - 6 * scaleFactor}
          stroke={stroke}
          strokeWidth={strokeWidth * 1.15}
        />
      )}

      {/* Stillbirth SB Indicator */}
      {isStillbirth && (
        <>
          <line x1={-S / 2 - 4 * scaleFactor} y1={S / 2 + 4 * scaleFactor} x2={S / 2 + 4 * scaleFactor} y2={-S / 2 - 4 * scaleFactor} stroke={stroke} strokeWidth={1.5 * scaleFactor} />
          <text x={S / 2 + 3 * scaleFactor} y={S / 2 + 4 * scaleFactor} textAnchor="start" fontSize={10 * scaleFactor} fill={stroke} style={{ userSelect: "none", fontFamily: BODY_FONT, fontWeight: 600 }}>
            SB
          </text>
        </>
      )}

      {/* Proband Arrow */}
      {node.proband && (
        <g transform={`translate(${-S / 2 - 3 * scaleFactor}, ${S / 2 + 3 * scaleFactor})`}>
          <line x1={-13 * scaleFactor} y1={13 * scaleFactor} x2={0} y2={0} stroke={stroke} strokeWidth={2.2 * scaleFactor} strokeLinecap="round" />
          <polygon points={`0,0 ${-2 * scaleFactor},${7 * scaleFactor} ${-7 * scaleFactor},${2 * scaleFactor}`} fill={stroke} />
          <text x={-18 * scaleFactor} y={17 * scaleFactor} textAnchor="middle" fontSize={11 * scaleFactor} fontWeight="bold" fill={stroke} style={{ userSelect: "none", fontFamily: BODY_FONT }}>
            P
          </text>
        </g>
      )}

      {/* Typography and Phenotypic Labels Below Symbol */}
      {(() => {
        const sf = scaleFactor;
        const autoLabelSize = (cfg.autoLabelFontSize ?? 11) * sf;
        let labelHeight = 0;
        if (autoLabel) {
          labelHeight = autoLabelSize + 4 * sf;
        } else if (node.label) {
          labelHeight = 14 * sf;
        }

        const showAgeSetting = cfg.showAge ?? true;
        const ageFontSize = (cfg.ageFontSize ?? 10) * sf;
        const ageH = ageFontSize + 3 * sf;

        const ageY = S / 2 + (labelHeight > 0 ? labelHeight + ageH : ageH + 3 * sf);
        if (showAgeSetting && (node.age || node.dob)) {
          labelHeight = labelHeight > 0 ? labelHeight + ageH : ageH + 3 * sf;
        }

        const conditionFontSize = 9 * sf;
        const conditionY = S / 2 + (labelHeight > 0 ? labelHeight + 11 * sf : 14 * sf);
        if (node.condition) {
          labelHeight = labelHeight > 0 ? labelHeight + 11 * sf : 14 * sf;
        }

        const genotypeOffset = (cfg.genotypeOffset ?? 3) * sf;
        const genotypeFontSize = (cfg.genotypeFontSize ?? 10) * sf;
        const genotypesToRender = [
          node.genotype,
          node.genotype2,
          ...(node.additionalGenotypes || [])
        ].filter((g): g is string => typeof g === "string" && g !== "");

        const renderGenotype = (genotype: string) => {
          const mutantColor = cfg.genotypeMutantColor || "#EF4444";
          const wildtypeColor = cfg.genotypeWildtypeColor || "#4B5563";
          const separatorColor = cfg.genotypeSeparatorColor || "#9CA3AF";

          return Array.from(genotype).map((char, idx) => {
            let fillChar = wildtypeColor;
            let fontWeight = "normal";
            if (char === "+") {
              fillChar = mutantColor;
              fontWeight = "bold";
            } else if (char === "/") {
              fillChar = separatorColor;
            }
            return (
              <tspan key={idx} fill={fillChar} fontWeight={fontWeight}>
                {char}
              </tspan>
            );
          });
        };

        return (
          <>
            {autoLabel && (
              <text
                x={0}
                y={S / 2 + autoLabelSize + 4 * sf}
                textAnchor="middle"
                fontSize={autoLabelSize}
                fill={cfg.autoLabelColor || "#4B5563"}
                style={{ userSelect: "none", fontFamily: BODY_FONT, fontWeight: 600 }}
              >
                {autoLabel}
              </text>
            )}
            {!autoLabel && cfg.showRelationshipLabels !== false && node.label && (
              <text
                x={0}
                y={S / 2 + 13 * sf}
                textAnchor="middle"
                fontSize={10.5 * sf}
                fontWeight="600"
                fill="#111827"
                style={{ userSelect: "none", fontFamily: BODY_FONT }}
              >
                {node.label}
              </text>
            )}
            {showAgeSetting && node.age && (
              <text
                x={0}
                y={ageY}
                textAnchor="middle"
                fontSize={ageFontSize}
                fill="#4B5563"
                style={{ userSelect: "none", fontFamily: BODY_FONT }}
              >
                {node.age.toLowerCase().endsWith("m") || node.age.toLowerCase().endsWith("y") ? node.age : `${node.age}y`}
              </text>
            )}
            {showAgeSetting && node.dob && !node.age && (
              <text
                x={0}
                y={ageY}
                textAnchor="middle"
                fontSize={ageFontSize}
                fill="#4B5563"
                style={{ userSelect: "none", fontFamily: BODY_FONT }}
              >
                {node.dob.length >= 4 ? `b.${node.dob.slice(0, 4)}` : node.dob}
              </text>
            )}
            {node.condition && (
              <text
                x={0}
                y={conditionY}
                textAnchor="middle"
                fontSize={conditionFontSize}
                fill="#4B5563"
                style={{ userSelect: "none", fontFamily: BODY_FONT, fontStyle: "italic" }}
              >
                {node.condition.length > 20 ? node.condition.slice(0, 19) + "…" : node.condition}
              </text>
            )}
            {cfg.showGenotypes && genotypesToRender.map((g, idx) => {
              const y = S / 2 + labelHeight + genotypeFontSize + genotypeOffset + idx * (genotypeFontSize + 2 * sf);
              return (
                <text
                  key={idx}
                  x={0}
                  y={y}
                  textAnchor="middle"
                  fontSize={genotypeFontSize}
                  style={{ userSelect: "none", fontFamily: BODY_FONT }}
                >
                  {renderGenotype(g)}
                </text>
              );
            })}
          </>
        );
      })()}
    </g>
  );
});
