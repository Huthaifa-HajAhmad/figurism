"use client";

import React, { useState, useEffect, useRef, useMemo } from "react";
import Link from "next/link";
import { 
  ArrowLeft, 
  Download, 
  LayoutGrid, 
  Sliders, 
  Layers, 
  Palette, 
  Plus, 
  X, 
  ZoomIn, 
  ZoomOut, 
  RotateCcw, 
  Loader2, 
  Check, 
  Sparkles,
  Type,
  Maximize2,
  FileText,
  Copy,
  Printer,
  ChevronDown,
  ChevronUp,
  Edit3,
  AlignLeft
} from "lucide-react";
import { CompositeCanvas } from "@/components/composer/CompositeCanvas";
import { 
  CompositePanelSlot, 
  MultiPanelLayoutGrid, 
  PanelLetterFormat,
  SavedFigure 
} from "@/lib/figures/types";
import { getSavedFigures } from "@/lib/figures/storage";
import { computeCompositeLayout, formatPanelLetter } from "@/components/composer/layout-math";
import { exportCompositeFigure } from "@/lib/export/composite-exporter";
import { PalettePicker } from "@/components/editor/PalettePicker";

const JOURNAL_PRESETS = [
  { value: "nature_double", label: "Nature Genetics (183mm)", width: 700, badge: "183mm" },
  { value: "ajhg_double", label: "AJHG / Cell (174mm)", width: 660, badge: "174mm" },
  { value: "gim_double", label: "GIM (178mm)", width: 680, badge: "178mm" },
  { value: "single_column", label: "Single Column (89mm)", width: 340, badge: "89mm" },
];

const GRID_OPTIONS: { value: MultiPanelLayoutGrid; label: string; description: string; count: number }[] = [
  { value: "2x2", label: "2 × 2 Grid", description: "4 Quadrant Panels (A, B, C, D)", count: 4 },
  { value: "1_top_2_bottom", label: "1 Top + 2 Bottom", description: "Hero Panel A on Top, B & C Bottom", count: 3 },
  { value: "2_top_1_bottom", label: "2 Top + 1 Bottom", description: "Panels A & B Top, Hero C Bottom", count: 3 },
  { value: "1x2", label: "1 × 2 Row", description: "2 Horizontal Panels (A, B)", count: 2 },
  { value: "2x1", label: "2 × 1 Column", description: "2 Vertical Stacked Panels (A, B)", count: 2 },
  { value: "1x3", label: "1 × 3 Strip", description: "3 Horizontal Strip Panels (A, B, C)", count: 3 },
  { value: "3x1", label: "3 × 1 Stack", description: "3 Vertical Stacked Panels (A, B, C)", count: 3 },
  { value: "2x3", label: "2 × 3 Matrix", description: "6 Panels (2 rows × 3 cols)", count: 6 },
  { value: "3x2", label: "3 × 2 Matrix", description: "6 Panels (3 rows × 2 cols)", count: 6 },
];

const LETTER_FORMATS: { value: PanelLetterFormat; label: string }[] = [
  { value: "(A)", label: "(A)" },
  { value: "A", label: "A" },
  { value: "Fig. 1A", label: "Fig. 1A" },
  { value: "a", label: "a" },
  { value: "(a)", label: "(a)" },
  { value: "A.", label: "A." },
  { value: "Panel A", label: "Panel A" },
  { value: "[A]", label: "[A]" },
];

interface TemplatePresetItem {
  templateId: string;
  title: string;
  captionNote?: string;
  data: Record<string, unknown>[];
  columnMappings: Record<string, string>;
}

const TEMPLATE_PRESETS: TemplatePresetItem[] = [
  {
    templateId: "volcano-plot",
    title: "Differential Expression",
    captionNote: "Volcano plot illustrating statistically significant upregulated and downregulated transcripts.",
    data: [
      { gene: "BRCA1", log2fc: 3.4, pvalue: 0.0001 },
      { gene: "TP53", log2fc: -2.1, pvalue: 0.003 },
      { gene: "EGFR", log2fc: 4.8, pvalue: 0.00005 },
      { gene: "MYC", log2fc: 1.9, pvalue: 0.012 },
      { gene: "VEGFA", log2fc: -1.2, pvalue: 0.045 },
      { gene: "TNF", log2fc: 0.4, pvalue: 0.23 },
    ],
    columnMappings: { x: "log2fc", y: "pvalue", label: "gene" },
  },
  {
    templateId: "box-plot",
    title: "Cohort Distribution",
    captionNote: "Box plot representation of biomarker quantification across control and treated arms.",
    data: [
      { category: "Control", value: 12.4 },
      { category: "Control", value: 14.1 },
      { category: "Control", value: 13.5 },
      { category: "Treated", value: 24.2 },
      { category: "Treated", value: 26.8 },
      { category: "Treated", value: 22.9 },
    ],
    columnMappings: { x: "category", y: "value" },
  },
  {
    templateId: "kaplan-meier",
    title: "Overall Survival",
    captionNote: "Kaplan-Meier survival curves comparing wildtype vs mutant carrier cohorts over 36 months.",
    data: [
      { time: 0, survival: 1.0, group: "Wildtype" },
      { time: 12, survival: 0.85, group: "Wildtype" },
      { time: 24, survival: 0.72, group: "Wildtype" },
      { time: 36, survival: 0.65, group: "Wildtype" },
      { time: 0, survival: 1.0, group: "Mutant" },
      { time: 12, survival: 0.60, group: "Mutant" },
      { time: 24, survival: 0.42, group: "Mutant" },
      { time: 36, survival: 0.28, group: "Mutant" },
    ],
    columnMappings: { time: "time", survival: "survival", group: "group" },
  },
  {
    templateId: "scatter-plot",
    title: "Correlation Analysis",
    captionNote: "Bivariate scatter plot displaying linear correlation across clinical samples.",
    data: [
      { x: 1.2, y: 15.4, label: "Sample 1" },
      { x: 2.4, y: 22.1, label: "Sample 2" },
      { x: 3.1, y: 28.5, label: "Sample 3" },
      { x: 4.5, y: 35.2, label: "Sample 4" },
      { x: 5.2, y: 44.0, label: "Sample 5" },
    ],
    columnMappings: { x: "x", y: "y", label: "label" },
  },
  {
    templateId: "pedigree-tree",
    title: "Clinical Pedigree Tree",
    captionNote: "Three-generation family pedigree depicting autosomal dominant inheritance of c.5266dupC.",
    data: [
      { individualId: "I-1", sex: "male", affected: false, deceased: true, age: "d.78", genotype: "wt" },
      { individualId: "I-2", sex: "female", affected: true, deceased: false, age: "74y", genotype: "c.5266dupC (+/-)", condition: "Breast Ca (48y)" },
      { individualId: "II-1", paternalId: "I-1", maternalId: "I-2", sex: "female", affected: true, carrier: true, proband: true, age: "42y", genotype: "c.5266dupC (+/-)", condition: "Ovarian Ca (40y)" },
      { individualId: "II-2", paternalId: "I-1", maternalId: "I-2", sex: "male", affected: false, carrier: true, deceased: false, age: "45y", genotype: "c.5266dupC (+/-)" },
    ],
    columnMappings: { individualId: "individualId", paternalId: "paternalId", maternalId: "maternalId", sex: "sex", affected: "affected", genotype: "genotype", age: "age", deceased: "deceased", proband: "proband", carrier: "carrier" },
  },
  {
    templateId: "mutation-lollipop",
    title: "TP53 Mutation Distribution",
    captionNote: "Lollipop plot illustrating amino-acid recurrent hotspot distribution along TP53 functional domains.",
    data: [
      { pos: 175, count: 48, hgvsp: "p.R175H", mutation_type: "missense", domain: "DBD" },
      { pos: 248, count: 62, hgvsp: "p.R248Q", mutation_type: "missense", domain: "DBD" },
      { pos: 273, count: 55, hgvsp: "p.R273H", mutation_type: "missense", domain: "DBD" },
      { pos: 282, count: 28, hgvsp: "p.R282W", mutation_type: "missense", domain: "DBD" },
      { pos: 196, count: 18, hgvsp: "p.R196*", mutation_type: "nonsense", domain: "DBD" },
      { pos: 213, count: 14, hgvsp: "p.Y213*", mutation_type: "nonsense", domain: "DBD" },
      { pos: 342, count: 8, hgvsp: "p.R342fs", mutation_type: "frameshift", domain: "OD" },
    ],
    columnMappings: { pos: "pos", count: "count", hgvsp: "hgvsp", mutation_type: "mutation_type", domain: "domain" },
  },
];

export default function ComposerPage() {
  const canvasContainerRef = useRef<HTMLDivElement>(null);

  const [figureTitle, setFigureTitle] = useState("Figure 1: Genomic & Clinical Architecture");
  const [layoutGrid, setLayoutGrid] = useState<MultiPanelLayoutGrid>("2x2");
  const [journalPreset, setJournalPreset] = useState("nature_double");
  const [gap, setGap] = useState(16);
  const [canvasHeight, setCanvasHeight] = useState(520);
  const [splitRatioRow, setSplitRatioRow] = useState(0.5);
  const [splitRatioCol, setSplitRatioCol] = useState(0.5);

  const [panelLetterFormat, setPanelLetterFormat] = useState<PanelLetterFormat>("(A)");
  const [panelLetterFontSize, setPanelLetterFontSize] = useState(18);
  const [panelLetterFontFamily, setPanelLetterFontFamily] = useState<'serif' | 'sans'>('serif');
  const [customLetters, setCustomLetters] = useState<Record<number, string>>({});

  const [zoom, setZoom] = useState(100);
  const [harmonizePalette, setHarmonizePalette] = useState(false);
  const [sharedPaletteId, setSharedPaletteId] = useState("okabe_ito");
  const [legendPosition, setLegendPosition] = useState<'none' | 'top' | 'bottom' | 'right'>('none');

  const [isCaptionOpen, setIsCaptionOpen] = useState(false);
  const [compositeCaptionIntro, setCompositeCaptionIntro] = useState("Integrated genomic profiling and cohort survival characterization across primary and secondary patient cohorts.");
  const [copiedCaptionFormat, setCopiedCaptionFormat] = useState<string | null>(null);

  const [isExporting, setIsExporting] = useState(false);
  const [savedFigures, setSavedFigures] = useState<SavedFigure[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [activeSlotIndex, setActiveSlotIndex] = useState<number | null>(null);
  const [modalTab, setModalTab] = useState<"saved" | "templates">("saved");

  // Initial seed panels
  const [panels, setPanels] = useState<CompositePanelSlot[]>([
    {
      id: "panel_init_0",
      slotIndex: 0,
      letter: "A",
      templateId: TEMPLATE_PRESETS[0].templateId,
      title: TEMPLATE_PRESETS[0].title,
      captionNote: TEMPLATE_PRESETS[0].captionNote,
      data: TEMPLATE_PRESETS[0].data,
      columnMappings: TEMPLATE_PRESETS[0].columnMappings,
      styles: { fontSize: 11, pointRadius: 4 },
    },
    {
      id: "panel_init_1",
      slotIndex: 1,
      letter: "B",
      templateId: TEMPLATE_PRESETS[1].templateId,
      title: TEMPLATE_PRESETS[1].title,
      captionNote: TEMPLATE_PRESETS[1].captionNote,
      data: TEMPLATE_PRESETS[1].data,
      columnMappings: TEMPLATE_PRESETS[1].columnMappings,
      styles: { fontSize: 11, barRadius: 3 },
    },
  ]);

  // Load saved figures from storage on mount
  useEffect(() => {
    async function loadFigures() {
      try {
        const figs = await getSavedFigures();
        setSavedFigures(figs);
      } catch (err) {
        console.error("Failed to load figures for composer:", err);
      }
    }
    loadFigures();
  }, []);

  const activePreset = useMemo(() => {
    return JOURNAL_PRESETS.find((p) => p.value === journalPreset) || JOURNAL_PRESETS[0];
  }, [journalPreset]);

  const canvasWidth = activePreset.width;

  const handleOpenAssignModal = (slotIndex: number) => {
    setActiveSlotIndex(slotIndex);
    setIsModalOpen(true);
  };

  const handleAssignSavedFigure = (figure: SavedFigure) => {
    if (activeSlotIndex === null) return;

    const newPanel: CompositePanelSlot = {
      id: `panel_${Date.now()}_${activeSlotIndex}`,
      slotIndex: activeSlotIndex,
      letter: customLetters[activeSlotIndex] || String.fromCharCode(65 + activeSlotIndex),
      figureId: figure.id,
      title: figure.title,
      captionNote: `${figure.title} representation in clinical cohort.`,
      templateId: figure.templateId,
      data: figure.dataSnapshot?.rows && figure.dataSnapshot.rows.length > 0
        ? figure.dataSnapshot.rows.map((r) => {
            const obj: Record<string, unknown> = {};
            figure.dataSnapshot.headers.forEach((h, idx) => {
              obj[h] = r[idx];
            });
            return obj;
          })
        : TEMPLATE_PRESETS[0].data,
      columnMappings: figure.editorState?.columnMappings || {},
      styles: figure.editorState?.styles || {},
      annotations: figure.editorState?.annotations || [],
    };

    setPanels((prev) => [...prev.filter((p) => p.slotIndex !== activeSlotIndex), newPanel]);
    setIsModalOpen(false);
    setActiveSlotIndex(null);
  };

  const handleAssignTemplate = (preset: typeof TEMPLATE_PRESETS[0]) => {
    if (activeSlotIndex === null) return;

    const newPanel: CompositePanelSlot = {
      id: `panel_${Date.now()}_${activeSlotIndex}`,
      slotIndex: activeSlotIndex,
      letter: customLetters[activeSlotIndex] || String.fromCharCode(65 + activeSlotIndex),
      title: preset.title,
      captionNote: preset.captionNote,
      templateId: preset.templateId,
      data: preset.data,
      columnMappings: preset.columnMappings,
      styles: { fontSize: 11 },
    };

    setPanels((prev) => [...prev.filter((p) => p.slotIndex !== activeSlotIndex), newPanel]);
    setIsModalOpen(false);
    setActiveSlotIndex(null);
  };

  const handleRemoveSlot = (slotIndex: number) => {
    setPanels((prev) => prev.filter((p) => p.slotIndex !== slotIndex));
  };

  const handleSwapSlots = (slotA: number, slotB: number) => {
    setPanels((prev) => {
      const panelA = prev.find((p) => p.slotIndex === slotA);
      const panelB = prev.find((p) => p.slotIndex === slotB);

      const rest = prev.filter((p) => p.slotIndex !== slotA && p.slotIndex !== slotB);

      const updated: CompositePanelSlot[] = [...rest];
      if (panelA) {
        updated.push({
          ...panelA,
          slotIndex: slotB,
          letter: customLetters[slotB] || String.fromCharCode(65 + slotB),
        });
      }
      if (panelB) {
        updated.push({
          ...panelB,
          slotIndex: slotA,
          letter: customLetters[slotA] || String.fromCharCode(65 + slotA),
        });
      }
      return updated;
    });
  };

  const handleExport = async (format: "png" | "svg" | "pdf", dpi: number = 300) => {
    if (!canvasContainerRef.current) return;
    setIsExporting(true);

    try {
      const slots = computeCompositeLayout(layoutGrid, canvasWidth, canvasHeight, gap, {
        splitRatioRow,
        splitRatioCol,
      });
      await exportCompositeFigure(canvasContainerRef.current, {
        totalWidth: canvasWidth,
        totalHeight: canvasHeight,
        slots,
        panels,
        panelLetterFormat,
        panelLetterFontSize,
        panelLetterFontFamily,
        legendPosition,
        sharedPaletteId,
        figureTitle,
        format,
        fileName: figureTitle.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
        dpi,
      });
    } catch (err) {
      console.error("Composite export failed:", err);
      alert("Export failed. Please try again.");
    } finally {
      setIsExporting(false);
    }
  };

  // Generate Manuscript Caption Strings
  const manuscriptCaptionMarkdown = useMemo(() => {
    const parts = panels
      .sort((a, b) => a.slotIndex - b.slotIndex)
      .map((p) => {
        const letStr = formatPanelLetter(p.letter || String.fromCharCode(65 + p.slotIndex), panelLetterFormat);
        return `**${letStr}** ${p.captionNote || `${p.title}.`}`;
      });
    return `**${figureTitle}.** ${compositeCaptionIntro} ${parts.join(" ")}`;
  }, [figureTitle, compositeCaptionIntro, panels, panelLetterFormat]);

  const manuscriptCaptionLatex = useMemo(() => {
    const parts = panels
      .sort((a, b) => a.slotIndex - b.slotIndex)
      .map((p) => {
        const letStr = formatPanelLetter(p.letter || String.fromCharCode(65 + p.slotIndex), panelLetterFormat);
        return `\\textbf{${letStr}} ${p.captionNote || `${p.title}.`}`;
      });
    return `\\begin{figure}[htbp]\n  \\centering\n  \\includegraphics[width=\\linewidth]{fig1.pdf}\n  \\caption{\\textbf{${figureTitle}.} ${compositeCaptionIntro} ${parts.join(" ")}}\n  \\label{fig:composite_1}\n\\end{figure}`;
  }, [figureTitle, compositeCaptionIntro, panels, panelLetterFormat]);

  const handleCopyCaption = (format: 'md' | 'text' | 'latex') => {
    const textToCopy = format === 'latex' 
      ? manuscriptCaptionLatex 
      : format === 'md' 
        ? manuscriptCaptionMarkdown 
        : manuscriptCaptionMarkdown.replace(/\*\*/g, '');
    
    navigator.clipboard.writeText(textToCopy);
    setCopiedCaptionFormat(format);
    setTimeout(() => setCopiedCaptionFormat(null), 2000);
  };

  return (
    <div className="flex flex-col h-screen bg-[#F9FAFB] overflow-hidden">
      {/* Studio Top Control Bar */}
      <header className="h-14 border-b border-gray-200 bg-white px-4 flex items-center justify-between flex-shrink-0 z-20 shadow-2xs">
        <div className="flex items-center gap-3">
          <Link
            href="/dashboard"
            className="p-1.5 text-gray-500 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors flex items-center gap-1 text-xs font-medium"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Workspace</span>
          </Link>

          <div className="h-4 w-px bg-gray-200" />

          {/* Editable Composite Title */}
          <input
            type="text"
            value={figureTitle}
            onChange={(e) => setFigureTitle(e.target.value)}
            className="text-sm font-bold text-gray-900 bg-transparent hover:bg-gray-50 focus:bg-white px-2 py-1 rounded border border-transparent focus:border-[#0D7377] outline-none transition-colors w-96 truncate"
          />
        </div>

        {/* Toolbar Center / Right */}
        <div className="flex items-center gap-3">
          {/* Journal Preset Selector */}
          <div className="flex items-center gap-1.5 bg-gray-100/80 p-1 rounded-lg border border-gray-200/60">
            <span className="text-[11px] font-semibold text-gray-600 px-1.5 uppercase tracking-wide">Journal:</span>
            <select
              value={journalPreset}
              onChange={(e) => setJournalPreset(e.target.value)}
              className="bg-white text-xs font-semibold text-gray-800 rounded px-2 py-1 border border-gray-200 shadow-2xs focus:outline-none focus:border-[#0D7377]"
            >
              {JOURNAL_PRESETS.map((p) => (
                <option key={p.value} value={p.value}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>

          {/* Zoom Controls */}
          <div className="flex items-center gap-1 bg-gray-100 p-1 rounded-lg border border-gray-200">
            <button
              onClick={() => setZoom((z) => Math.max(z - 15, 40))}
              className="p-1 text-gray-600 hover:text-gray-900 rounded"
              title="Zoom out"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="text-[11px] font-mono font-medium text-gray-700 w-10 text-center select-none">
              {zoom}%
            </span>
            <button
              onClick={() => setZoom((z) => Math.min(z + 15, 160))}
              className="p-1 text-gray-600 hover:text-gray-900 rounded"
              title="Zoom in"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setZoom(100)}
              className="p-1 text-gray-500 hover:text-gray-900 rounded ml-0.5"
              title="Reset Zoom"
            >
              <RotateCcw className="w-3 h-3" />
            </button>
          </div>

          {/* Export Action Buttons */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => handleExport("svg")}
              disabled={isExporting}
              className="border border-gray-200 hover:border-[#0D7377] text-gray-700 hover:text-[#0D7377] bg-white px-3 py-1.5 rounded-lg text-xs font-semibold transition-all shadow-2xs disabled:opacity-50"
              title="Export as vector SVG"
            >
              Vector SVG
            </button>

            <button
              onClick={() => handleExport("pdf")}
              disabled={isExporting}
              className="border border-gray-200 hover:border-[#0D7377] text-gray-700 hover:text-[#0D7377] bg-white px-3 py-1.5 rounded-lg text-xs font-semibold transition-all shadow-2xs disabled:opacity-50 flex items-center gap-1"
              title="Print-ready vector PDF"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>PDF</span>
            </button>

            <button
              onClick={() => handleExport("png", 300)}
              disabled={isExporting}
              className="bg-[#0D7377] hover:bg-[#0b5a5d] text-white px-3.5 py-1.5 rounded-lg text-xs font-semibold shadow-sm transition-all flex items-center gap-1.5 disabled:opacity-50"
              title="Export at 300 DPI publication raster"
            >
              {isExporting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Exporting...</span>
                </>
              ) : (
                <>
                  <Download className="w-3.5 h-3.5" />
                  <span>300 DPI PNG</span>
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main Studio Body: Left Sidebar + Center Canvas */}
      <div className="flex flex-1 overflow-hidden relative">
        {/* Left Sidebar Controls */}
        <aside className="w-80 flex-shrink-0 bg-white border-r border-gray-200 flex flex-col shadow-xs z-10 overflow-y-auto p-4 space-y-5">
          {/* 1. Layout Preset Selector */}
          <section className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-gray-800 uppercase tracking-wide flex items-center gap-1.5">
                <LayoutGrid className="w-3.5 h-3.5 text-[#0D7377]" />
                <span>Layout Template</span>
              </span>
              <span className="text-[10px] font-mono text-gray-400">9 Presets</span>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              {GRID_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  onClick={() => setLayoutGrid(opt.value)}
                  className={`p-2 rounded-xl border text-left transition-all ${
                    layoutGrid === opt.value
                      ? "border-[#0D7377] bg-[#0D7377]/5 ring-1 ring-[#0D7377]"
                      : "border-gray-200 hover:border-gray-300 bg-white"
                  }`}
                >
                  <span className="text-xs font-bold text-gray-900 block">{opt.label}</span>
                  <span className="text-[10px] text-gray-500 block leading-tight mt-0.5">
                    {opt.description}
                  </span>
                </button>
              ))}
            </div>
          </section>

          {/* 2. Grid Ratios & Geometry */}
          {(layoutGrid === '1_top_2_bottom' || layoutGrid === '2_top_1_bottom' || layoutGrid === '2x1' || layoutGrid === '1x2' || layoutGrid === '2x2') && (
            <section className="space-y-2.5 bg-gray-50/70 p-3 rounded-xl border border-gray-100">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-gray-800 uppercase tracking-wide flex items-center gap-1.5">
                  <Sliders className="w-3.5 h-3.5 text-[#0D7377]" />
                  <span>Grid Split Ratios</span>
                </span>
                <button
                  onClick={() => {
                    setSplitRatioRow(0.5);
                    setSplitRatioCol(0.5);
                  }}
                  className="text-[10px] text-[#0D7377] hover:underline"
                >
                  Reset 50/50
                </button>
              </div>

              {(layoutGrid === '1_top_2_bottom' || layoutGrid === '2_top_1_bottom' || layoutGrid === '2x1' || layoutGrid === '2x2') && (
                <div>
                  <div className="flex justify-between text-[11px] text-gray-600 mb-1">
                    <span>Row Split (Top / Bottom)</span>
                    <span className="font-mono">{Math.round(splitRatioRow * 100)} / {Math.round((1 - splitRatioRow) * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min="0.3"
                    max="0.7"
                    step="0.05"
                    value={splitRatioRow}
                    onChange={(e) => setSplitRatioRow(parseFloat(e.target.value))}
                    className="w-full accent-[#0D7377]"
                  />
                </div>
              )}

              {(layoutGrid === '1x2' || layoutGrid === '2x2') && (
                <div>
                  <div className="flex justify-between text-[11px] text-gray-600 mb-1">
                    <span>Column Split (Left / Right)</span>
                    <span className="font-mono">{Math.round(splitRatioCol * 100)} / {Math.round((1 - splitRatioCol) * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min="0.3"
                    max="0.7"
                    step="0.05"
                    value={splitRatioCol}
                    onChange={(e) => setSplitRatioCol(parseFloat(e.target.value))}
                    className="w-full accent-[#0D7377]"
                  />
                </div>
              )}
            </section>
          )}

          {/* 3. Panel Lettering Configuration */}
          <section className="space-y-3 bg-gray-50/70 p-3.5 rounded-xl border border-gray-100">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-gray-800 uppercase tracking-wide flex items-center gap-1.5">
                <Type className="w-3.5 h-3.5 text-[#0D7377]" />
                <span>Panel Lettering</span>
              </span>
              <div className="flex items-center bg-gray-200/80 p-0.5 rounded-md text-[10px] font-semibold">
                <button
                  type="button"
                  onClick={() => setPanelLetterFontFamily('serif')}
                  className={`px-1.5 py-0.5 rounded transition-colors ${panelLetterFontFamily === 'serif' ? 'bg-white text-gray-900 shadow-2xs' : 'text-gray-600'}`}
                >
                  Serif
                </button>
                <button
                  type="button"
                  onClick={() => setPanelLetterFontFamily('sans')}
                  className={`px-1.5 py-0.5 rounded transition-colors ${panelLetterFontFamily === 'sans' ? 'bg-white text-gray-900 shadow-2xs' : 'text-gray-600'}`}
                >
                  Sans
                </button>
              </div>
            </div>

            <div>
              <label className="text-[11px] text-gray-600 block mb-1">Lettering Format</label>
              <div className="grid grid-cols-4 gap-1">
                {LETTER_FORMATS.map((fmt) => (
                  <button
                    key={fmt.value}
                    type="button"
                    onClick={() => setPanelLetterFormat(fmt.value)}
                    className={`py-1 text-xs font-semibold rounded border transition-colors ${
                      panelLetterFormat === fmt.value
                        ? "bg-[#0D7377] text-white border-[#0D7377]"
                        : "bg-white text-gray-700 border-gray-200 hover:bg-gray-50"
                    }`}
                  >
                    {fmt.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="flex justify-between text-[11px] text-gray-600 mb-1">
                <span>Font Size</span>
                <span className="font-mono">{panelLetterFontSize}px</span>
              </div>
              <input
                type="range"
                min="12"
                max="28"
                value={panelLetterFontSize}
                onChange={(e) => setPanelLetterFontSize(parseInt(e.target.value))}
                className="w-full accent-[#0D7377]"
              />
            </div>
          </section>

          {/* 4. Spacing & Dimensions */}
          <section className="space-y-3 bg-gray-50/70 p-3.5 rounded-xl border border-gray-100">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-gray-800 uppercase tracking-wide flex items-center gap-1.5">
                <Sliders className="w-3.5 h-3.5 text-[#0D7377]" />
                <span>Dimensions & Gap</span>
              </span>
            </div>

            <div>
              <div className="flex justify-between text-[11px] text-gray-600 mb-1">
                <span>Inter-Panel Gap</span>
                <span className="font-mono">{gap}px</span>
              </div>
              <input
                type="range"
                min="6"
                max="32"
                value={gap}
                onChange={(e) => setGap(parseInt(e.target.value))}
                className="w-full accent-[#0D7377]"
              />
            </div>

            <div>
              <div className="flex justify-between text-[11px] text-gray-600 mb-1">
                <span>Total Height Budget</span>
                <span className="font-mono">{canvasHeight}px</span>
              </div>
              <input
                type="range"
                min="380"
                max="780"
                step="10"
                value={canvasHeight}
                onChange={(e) => setCanvasHeight(parseInt(e.target.value))}
                className="w-full accent-[#0D7377]"
              />
            </div>
          </section>

          {/* 5. One-Click Palette Harmonization & Shared Legend */}
          <section className="space-y-3 bg-gray-50/70 p-3.5 rounded-xl border border-gray-100">
            <label className="flex items-center justify-between text-xs font-bold text-gray-800 uppercase tracking-wide cursor-pointer">
              <span className="flex items-center gap-1.5">
                <Palette className="w-3.5 h-3.5 text-[#0D7377]" />
                <span>Harmonize Palettes</span>
              </span>
              <input
                type="checkbox"
                checked={harmonizePalette}
                onChange={(e) => setHarmonizePalette(e.target.checked)}
                className="rounded border-gray-300 text-[#0D7377] focus:ring-[#0D7377] w-4 h-4 cursor-pointer"
              />
            </label>

            {harmonizePalette && (
              <div className="space-y-2 pt-2 border-t border-gray-200/60">
                <span className="text-[11px] text-gray-600 block">
                  Select color palette applied to all sub-panels:
                </span>
                <PalettePicker
                  selectedId={sharedPaletteId}
                  onSelect={(id) => setSharedPaletteId(id)}
                />

                <div className="pt-2">
                  <span className="text-[11px] text-gray-600 block mb-1">Unified Legend Strip</span>
                  <div className="grid grid-cols-3 gap-1">
                    {(['none', 'top', 'bottom'] as const).map((pos) => (
                      <button
                        key={pos}
                        type="button"
                        onClick={() => setLegendPosition(pos)}
                        className={`py-1 text-xs font-semibold rounded border transition-colors capitalize ${
                          legendPosition === pos
                            ? "bg-[#0D7377] text-white border-[#0D7377]"
                            : "bg-white text-gray-700 border-gray-200 hover:bg-gray-50"
                        }`}
                      >
                        {pos}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </section>

          {/* 6. Active Slots Summary */}
          <section className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-gray-800 uppercase tracking-wide block">
                Active Panel Slots
              </span>
              <span className="text-[10px] text-gray-400 font-mono">
                {panels.length} Assigned
              </span>
            </div>
            <div className="space-y-1.5">
              {panels.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between bg-white border border-gray-200 px-2.5 py-1.5 rounded-lg text-xs"
                >
                  <div className="flex items-center gap-2 truncate">
                    <span className="w-5 h-5 rounded bg-[#0D7377]/10 text-[#0D7377] font-serif font-bold text-xs flex items-center justify-center">
                      {formatPanelLetter(p.letter || String.fromCharCode(65 + p.slotIndex), panelLetterFormat)}
                    </span>
                    <span className="font-medium text-gray-800 truncate">
                      {p.title || p.templateId}
                    </span>
                  </div>
                  <button
                    onClick={() => handleRemoveSlot(p.slotIndex)}
                    className="p-1 text-gray-400 hover:text-red-500 rounded hover:bg-red-50 transition-colors"
                    title="Remove panel"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </section>
        </aside>

        {/* Center Canvas Viewport */}
        <main className="flex-1 flex flex-col relative overflow-hidden bg-[#F4F4F1]">
          {/* Dimensions Tag Banner */}
          <div className="px-4 py-2 bg-white/80 backdrop-blur-xs border-b border-gray-200/60 flex items-center justify-between text-xs text-gray-500 flex-shrink-0 z-10">
            <span className="flex items-center gap-1.5 font-medium text-gray-700">
              <span className="w-2 h-2 rounded-full bg-[#0D7377]" />
              {activePreset.label} • {canvasWidth} × {canvasHeight} px
            </span>
            <div className="flex items-center gap-3">
              <button
                onClick={() => setIsCaptionOpen(!isCaptionOpen)}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold border transition-all ${
                  isCaptionOpen
                    ? "bg-[#0D7377] text-white border-[#0D7377]"
                    : "bg-white text-gray-700 border-gray-200 hover:bg-gray-50"
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Manuscript Caption</span>
                {isCaptionOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
              </button>
              <span className="font-mono text-[11px] bg-gray-100 px-2 py-0.5 rounded text-gray-600 border border-gray-200/60">
                Target Print: 300 DPI Vector-Aligned
              </span>
            </div>
          </div>

          {/* Interactive Composite Viewport */}
          <div
            className="flex-1 overflow-auto flex items-center justify-center p-8 relative"
            style={{
              backgroundImage: "radial-gradient(#d1d5db 1.2px, transparent 1.2px)",
              backgroundSize: "24px 24px",
            }}
          >
            <CompositeCanvas
              ref={canvasContainerRef}
              layoutGrid={layoutGrid}
              width={canvasWidth}
              height={canvasHeight}
              gap={gap}
              splitRatioRow={splitRatioRow}
              splitRatioCol={splitRatioCol}
              panelLetterFormat={panelLetterFormat}
              panelLetterFontSize={panelLetterFontSize}
              panelLetterFontFamily={panelLetterFontFamily}
              panels={panels}
              onSlotClick={handleOpenAssignModal}
              onRemoveSlot={handleRemoveSlot}
              onSwapSlots={handleSwapSlots}
              harmonizePalette={harmonizePalette}
              sharedPaletteId={sharedPaletteId}
              legendPosition={legendPosition}
              zoom={zoom}
            />
          </div>

          {/* Collapsible Manuscript Caption Drawer */}
          {isCaptionOpen && (
            <div className="bg-white border-t border-gray-200 shadow-xl p-4 max-h-72 overflow-y-auto flex-shrink-0 z-20 animate-in slide-in-from-bottom-6 duration-200">
              <div className="max-w-4xl mx-auto space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <AlignLeft className="w-4 h-4 text-[#0D7377]" />
                    <h4 className="text-xs font-bold text-gray-900 uppercase tracking-wide">
                      Publication Manuscript Caption Builder
                    </h4>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleCopyCaption('md')}
                      className="px-2.5 py-1 text-xs font-medium text-gray-700 hover:text-gray-900 bg-gray-100 hover:bg-gray-200 rounded-md transition-colors flex items-center gap-1"
                      title="Copy formatted markdown caption"
                    >
                      {copiedCaptionFormat === 'md' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>Markdown</span>
                    </button>
                    <button
                      onClick={() => handleCopyCaption('latex')}
                      className="px-2.5 py-1 text-xs font-medium text-gray-700 hover:text-gray-900 bg-gray-100 hover:bg-gray-200 rounded-md transition-colors flex items-center gap-1"
                      title="Copy LaTeX figure block"
                    >
                      {copiedCaptionFormat === 'latex' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>LaTeX</span>
                    </button>
                    <button
                      onClick={() => setIsCaptionOpen(false)}
                      className="p-1 text-gray-400 hover:text-gray-600 rounded"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Overall Caption Summary Input */}
                <div>
                  <label className="text-[11px] font-semibold text-gray-600 block mb-1">
                    Figure Overview & Context
                  </label>
                  <textarea
                    value={compositeCaptionIntro}
                    onChange={(e) => setCompositeCaptionIntro(e.target.value)}
                    rows={2}
                    className="w-full text-xs p-2 border border-gray-200 rounded-lg outline-none focus:border-[#0D7377] resize-none"
                    placeholder="Enter main figure overview description..."
                  />
                </div>

                {/* Sub-panel descriptions */}
                <div className="space-y-2 pt-1">
                  <label className="text-[11px] font-semibold text-gray-600 block">
                    Sub-panel Notes
                  </label>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                    {panels.map((p) => {
                      const letStr = formatPanelLetter(p.letter || String.fromCharCode(65 + p.slotIndex), panelLetterFormat);
                      return (
                        <div key={p.id} className="flex items-start gap-2 bg-gray-50 p-2 rounded-lg border border-gray-100">
                          <span className="font-bold text-xs font-serif text-[#0D7377] pt-1">
                            {letStr}
                          </span>
                          <input
                            type="text"
                            value={p.captionNote || ""}
                            onChange={(e) => {
                              const val = e.target.value;
                              setPanels((prev) =>
                                prev.map((item) => (item.id === p.id ? { ...item, captionNote: val } : item))
                              );
                            }}
                            className="flex-1 text-xs bg-white border border-gray-200 rounded px-2 py-1 outline-none focus:border-[#0D7377]"
                            placeholder={`Describe Panel ${p.letter}...`}
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Modal: Assign Saved Figure or Template */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-gray-200 w-full max-w-xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between bg-gray-50/50">
              <div>
                <h3 className="text-base font-bold text-gray-900">
                  Assign Slot {activeSlotIndex !== null ? String.fromCharCode(65 + activeSlotIndex) : ""}
                </h3>
                <p className="text-xs text-gray-500">
                  Select an existing saved figure from your workspace or pick a standard template.
                </p>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Tabs */}
            <div className="flex border-b border-gray-200 px-6 gap-4 bg-white">
              <button
                onClick={() => setModalTab("saved")}
                className={`py-3 text-xs font-semibold border-b-2 transition-colors ${
                  modalTab === "saved"
                    ? "border-[#0D7377] text-[#0D7377]"
                    : "border-transparent text-gray-500 hover:text-gray-800"
                }`}
              >
                Saved Figures ({savedFigures.length})
              </button>
              <button
                onClick={() => setModalTab("templates")}
                className={`py-3 text-xs font-semibold border-b-2 transition-colors ${
                  modalTab === "templates"
                    ? "border-[#0D7377] text-[#0D7377]"
                    : "border-transparent text-gray-500 hover:text-gray-800"
                }`}
              >
                Template Library ({TEMPLATE_PRESETS.length})
              </button>
            </div>

            {/* Modal Content */}
            <div className="p-6 max-h-96 overflow-y-auto space-y-3">
              {modalTab === "saved" ? (
                savedFigures.length > 0 ? (
                  savedFigures.map((fig) => (
                    <div
                      key={fig.id}
                      onClick={() => handleAssignSavedFigure(fig)}
                      className="flex items-center justify-between p-3.5 border border-gray-200 hover:border-[#0D7377] rounded-xl hover:bg-[#0D7377]/5 transition-all cursor-pointer group"
                    >
                      <div>
                        <span className="text-xs font-bold text-gray-900 group-hover:text-[#0D7377] transition-colors block">
                          {fig.title}
                        </span>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-[10px] font-semibold bg-gray-100 text-gray-600 px-2 py-0.5 rounded">
                            {fig.templateId}
                          </span>
                          <span className="text-[10px] text-gray-400 font-mono">
                            {new Date(fig.updatedAt).toLocaleDateString()}
                          </span>
                        </div>
                      </div>
                      <span className="text-xs font-semibold text-[#0D7377] opacity-0 group-hover:opacity-100 transition-opacity">
                        Select →
                      </span>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-8 text-gray-400">
                    <p className="text-xs">No saved figures found in your workspace.</p>
                    <p className="text-[11px] text-gray-400 mt-1">
                      Choose from the Template Library tab to get started immediately.
                    </p>
                  </div>
                )
              ) : (
                TEMPLATE_PRESETS.map((tmpl) => (
                  <div
                    key={tmpl.templateId}
                    onClick={() => handleAssignTemplate(tmpl)}
                    className="flex items-center justify-between p-3.5 border border-gray-200 hover:border-[#0D7377] rounded-xl hover:bg-[#0D7377]/5 transition-all cursor-pointer group"
                  >
                    <div>
                      <span className="text-xs font-bold text-gray-900 group-hover:text-[#0D7377] transition-colors block">
                        {tmpl.title}
                      </span>
                      <span className="text-[10px] text-gray-500 block mt-0.5">
                        Template: {tmpl.templateId}
                      </span>
                    </div>
                    <span className="text-xs font-semibold text-[#0D7377] opacity-0 group-hover:opacity-100 transition-opacity">
                      Use Template →
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

