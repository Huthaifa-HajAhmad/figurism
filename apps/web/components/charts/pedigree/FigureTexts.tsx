import React, { useEffect, useRef } from "react";
import * as d3 from "d3";
import type { EditorStyles, FigureAnnotation } from "@/lib/figures/types";
import { renderAnnotations } from "../annotations/AnnotationRenderer";
import { drawNotes, drawTitles } from "../chart-frame";
import type { FrameLayout } from "../frame-layout";

interface FigureTextsProps {
  frame: FrameLayout;
  width: number;
  styles: EditorStyles;
  annotations?: FigureAnnotation[];
}

/** A family tree has no axes, so annotations that belong to a value have no place in it. */
const noScale = () => undefined;

/** The title, the panel letter, the note about the table and the labels that the user added, drawn like in the other charts. */
export function FigureTexts({ frame, width, styles, annotations }: FigureTextsProps) {
  const layerRef = useRef<SVGGElement>(null);
  useEffect(() => {
    const layer = d3.select(layerRef.current!);
    layer.selectAll("*").remove();
    drawTitles(layer, frame, width, styles);
    const { margin, innerWidth, innerHeight } = frame;
    const plot = layer.append("g").attr("transform", `translate(${margin.left},${margin.top})`);
    drawNotes({ ...frame, g: plot }, styles);
    renderAnnotations(plot, annotations, { xScale: noScale, yScale: noScale, innerWidth, innerHeight });
  }, [frame, width, styles, annotations]);
  return <g ref={layerRef} />;
}
