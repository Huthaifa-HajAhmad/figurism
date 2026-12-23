import { describe, it, expect } from "vitest";
import * as d3 from "d3";
import { renderAnnotations } from "../AnnotationRenderer";
import { FigureAnnotation } from "@/lib/figures/types";

describe("AnnotationRenderer", () => {
  it("should render a significance bracket with downturn ticks and statistical label", () => {
    const svg = d3.select(document.createElementNS("http://www.w3.org/2000/svg", "svg"));
    const g = svg.append("g");

    const xScale = d3.scaleBand().domain(["Control", "Treated"]).range([0, 300]);
    const yScale = d3.scaleLinear().domain([0, 100]).range([200, 0]);

    const annotations: FigureAnnotation[] = [
      {
        id: "b1",
        type: "bracket",
        group1: "Control",
        group2: "Treated",
        yElevation: 20,
        label: "***",
      },
    ];

    renderAnnotations(g, annotations, {
      xScale,
      yScale,
      innerWidth: 300,
      innerHeight: 200,
    });

    const layer = g.select(".figurism-annotations-layer");
    expect(layer.empty()).toBe(false);

    const bracket = layer.select(".annotation-bracket");
    expect(bracket.empty()).toBe(false);

    const path = bracket.select("path");
    expect(path.empty()).toBe(false);
    expect(path.attr("d")).toContain("M");

    const text = bracket.select("text");
    expect(text.text()).toBe("***");
  });

  it("should render a callout pin with anchor dot and leader line", () => {
    const svg = d3.select(document.createElementNS("http://www.w3.org/2000/svg", "svg"));
    const g = svg.append("g");

    const xScale = d3.scaleLinear().domain([-5, 5]).range([0, 400]);
    const yScale = d3.scaleLinear().domain([0, 10]).range([300, 0]);

    const sampleData = [
      { gene: "TP53", log2fc: 3.2, pval: 8.5 },
      { gene: "BRCA1", log2fc: -2.1, pval: 6.2 },
    ];

    const annotations: FigureAnnotation[] = [
      {
        id: "c1",
        type: "callout",
        featureId: "TP53",
        customLabel: "TP53 (FDR < 0.001)",
        dx: 30,
        dy: -40,
      },
    ];

    renderAnnotations(g, annotations, {
      xScale,
      yScale,
      innerWidth: 400,
      innerHeight: 300,
      data: sampleData,
      xKey: "log2fc",
      yKey: "pval",
      labelKey: "gene",
    });

    const callout = g.select(".annotation-callout");
    expect(callout.empty()).toBe(false);

    const circle = callout.select("circle");
    expect(circle.empty()).toBe(false);

    const leader = callout.select("path");
    expect(leader.empty()).toBe(false);

    const text = callout.select("text");
    expect(text.text()).toBe("TP53 (FDR < 0.001)");
  });

  it("should render text label annotations", () => {
    const svg = d3.select(document.createElementNS("http://www.w3.org/2000/svg", "svg"));
    const g = svg.append("g");

    const annotations: FigureAnnotation[] = [
      {
        id: "t1",
        type: "text",
        text: "Overexpressed Region",
        xPercent: 75,
        yPercent: 20,
        fontWeight: "bold",
      },
    ];

    renderAnnotations(g, annotations, {
      xScale: null,
      yScale: null,
      innerWidth: 400,
      innerHeight: 300,
    });

    const textGroup = g.select(".annotation-text");
    expect(textGroup.empty()).toBe(false);
    expect(textGroup.select("text").text()).toBe("Overexpressed Region");
  });
});

describe("annotations that do not match the chart", () => {
  const draw = (annotation: FigureAnnotation) => {
    const g = d3.select(document.createElementNS("http://www.w3.org/2000/svg", "svg")).append("g");
    renderAnnotations(g, [annotation], {
      xScale: d3.scaleBand().domain(["Control", "Treated"]).range([0, 300]),
      yScale: d3.scaleLinear().domain([0, 100]).range([200, 0]),
      innerWidth: 300,
      innerHeight: 200,
      data: [{ group: "Control", value: 50 }],
      xKey: "group",
      yKey: "value",
    });
    return g;
  };

  it("does not draw a significance bracket between groups that the chart does not have", () => {
    const g = draw({ id: "b", type: "bracket", group1: "Control", group2: "Deleted", yElevation: 20, label: "***" });
    expect(g.selectAll(".annotation-bracket").size()).toBe(0);
  });

  it("keeps an offset of 0", () => {
    const g = draw({ id: "c", type: "callout", featureId: "Control", dx: 0, dy: 0 });
    expect(g.select(".annotation-callout path").attr("d")).toBe("M 75 100 L 75 100 L 75 100");
  });
});
