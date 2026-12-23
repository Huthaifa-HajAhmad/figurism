"use client";

import React, { useState, useMemo, useEffect } from "react";
import { ChartRenderer } from "@/components/charts/ChartRenderer";
import { useDataStore } from "@/stores/data-store";
import { useTemplateStore } from "@/stores/template-store";
import { exportSvgToPng } from "@/lib/export/png-exporter";
import { exportToPdf, exportToSvg } from "@/lib/export/pdf-exporter";
import { PalettePicker } from "@/components/editor/PalettePicker";
import { CustomSelect } from "@/components/ui/CustomSelect";
import { EditableTitle } from "@/components/editor/EditableTitle";
import { getFigureById, saveFigure } from "@/lib/figures/storage";
import { EditorStyles, SavedFigure, FigureAnnotation } from "@/lib/figures/types";
import { getTemplateDefaultData } from "@/lib/sample-data/template-defaults";
import { TemplateRegistry } from "@/lib/templates/registry";
import { 
  Undo2, 
  Redo2, 
  ZoomIn, 
  ZoomOut, 
  RotateCcw, 
  ChevronUp, 
  ChevronDown, 
  SlidersHorizontal, 
  Table2,
  Download,
  Loader2,
  Save,
  Check,
  Ruler,
  Paintbrush,
  Sparkles,
  Maximize2,
  Pin,
  Trash2,
  Zap,
  Tag
} from "lucide-react";

const CHART_TYPES = [
  { value: "pedigree-tree", label: "Clinical Pedigree Tree (NSGC / .ppro)", badge: "Clinical Genomics" },
  { value: "mutation-lollipop", label: "Mutation Lollipop Plot", badge: "Genomics" },
  { value: "volcano-plot", label: "Volcano Plot (RNA-seq)", badge: "Genomics" },
  { value: "manhattan-plot", label: "Manhattan Plot (GWAS)", badge: "Genomics" },
  { value: "kaplan-meier", label: "Kaplan-Meier Survival", badge: "Clinical" },
  { value: "roc-curve", label: "ROC Curve (Diagnostic)", badge: "Clinical" },
  { value: "forest-plot", label: "Forest Plot (Meta-analysis)", badge: "Biomedical" },
  { value: "heatmap", label: "Clustered Heatmap", badge: "Biomedical" },
  { value: "box-plot", label: "Box Plot", badge: "Statistical" },
  { value: "violin-plot", label: "Violin Plot (Distribution)", badge: "Statistical" },
  { value: "bar-chart", label: "Bar Chart" },
  { value: "scatter-plot", label: "Scatter Plot" },
  { value: "line-chart", label: "Line Chart" },
];

const JOURNAL_PRESETS = [
  { value: "nature_genetics_2col", label: "Nature Genetics (183mm Double Column)", badge: "183mm" },
  { value: "ajhg_2col", label: "AJHG (174mm Double Column)", badge: "174mm" },
  { value: "gim_2col", label: "Genetics in Medicine (178mm Double Column)", badge: "178mm" },
  { value: "nature_genetics", label: "Nature Genetics (89mm Single Column)", badge: "89mm" },
  { value: "ajhg", label: "AJHG (85mm Single Column)", badge: "85mm" },
  { value: "gim", label: "Genetics in Medicine (86mm Single Column)", badge: "86mm" },
];

const JOURNAL_DIMENSIONS: Record<string, string> = {
  nature_genetics_2col: "183mm × 120mm (Double Column)",
  ajhg_2col: "174mm × 115mm (Double Column)",
  gim_2col: "178mm × 115mm (Double Column)",
  nature_genetics: "89mm × 89mm (Single Column)",
  ajhg: "85mm × 85mm (Single Column)",
  ajmg: "83mm × 83mm (Single Column)",
  gim: "86mm × 86mm (Single Column)",
};

const DEFAULT_STYLES: EditorStyles = {
  fontSize: 12,
  showGrid: true,
  gridStyle: "dashed",
  gridColor: "#E5E7EB",
  xAxisTitle: "",
  xAxisFontSize: 12,
  xAxisColor: "#374151",
  xTickFontSize: 11,
  xTickColor: "#4B5563",
  xTickRotation: 0,
  yAxisTitle: "",
  yAxisFontSize: 12,
  yAxisColor: "#374151",
  yTickFontSize: 11,
  yTickColor: "#4B5563",
  pointRadius: 4,
  pointOpacity: 0.8,
  barRadius: 3,
  lineWidth: 2,
  thresholdY: 1.301,
  thresholdX: 1.0,
  thresholdColor: "#EF4444",
  showThresholds: false,
  panelLetter: "",
  marginTop: 45,
  marginRight: 30,
  marginBottom: 55,
  marginLeft: 65,
};

type StudioTab = "data" | "axes" | "marks" | "lines" | "canvas";

export default function EditorClient({ figureId }: { figureId?: string }) {
  const { parsedData, setParsedData } = useDataStore();
  const { 
    selectedTemplateId, 
    currentTemplate, 
    columnMappings, 
    setColumnMapping,
    figureTitle,
    setFigureTitle
  } = useTemplateStore();

  const [currentFigId, setCurrentFigId] = useState<string | undefined>(figureId);
  const [activeTab, setActiveTab] = useState<StudioTab>("data");
  const [chartType, setChartType] = useState(selectedTemplateId || "pedigree-tree");
  const [journalPreset, setJournalPreset] = useState(
    ["pedigree-tree", "mutation-lollipop", "manhattan-plot", "heatmap", "forest-plot"].includes(selectedTemplateId || "pedigree-tree")
      ? "nature_genetics_2col"
      : "ajhg"
  );
  const [zoom, setZoom] = useState(100);
  const [styles, setStyles] = useState<EditorStyles>(DEFAULT_STYLES);
  const [annotations, setAnnotations] = useState<FigureAnnotation[]>([]);
  const [isExporting, setIsExporting] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [isDataDrawerOpen, setIsDataDrawerOpen] = useState(false);

  // Synchronize when selectedTemplateId changes from template gallery / store
  useEffect(() => {
    if (selectedTemplateId) {
      setChartType(selectedTemplateId);
      const isWide = ["pedigree-tree", "mutation-lollipop", "manhattan-plot", "heatmap", "forest-plot"].includes(selectedTemplateId);
      if (isWide) {
        setJournalPreset("nature_genetics_2col");
      }
    }
  }, [selectedTemplateId]);

  // Annotation Sub-controls State
  const [bracketG1, setBracketG1] = useState<string>("");
  const [bracketG2, setBracketG2] = useState<string>("");
  const [bracketLabel, setBracketLabel] = useState<string>("***");
  const [bracketElevation, setBracketElevation] = useState<number>(30);
  const [selectedFeatureToPin, setSelectedFeatureToPin] = useState<string>("");
  const [customPinLabel, setCustomPinLabel] = useState<string>("");
  const [customText, setCustomText] = useState<string>("");
  const [textXPercent, setTextXPercent] = useState<number>(50);
  const [textYPercent, setTextYPercent] = useState<number>(20);

  // Rehydration on mount when figureId is provided
  useEffect(() => {
    if (!currentFigId) return;
    async function loadFigure() {
      try {
        const fig = await getFigureById(currentFigId!);
        if (fig) {
          if (fig.title) setFigureTitle(fig.title);
          if (fig.templateId) setChartType(fig.templateId);
          if (fig.journalPreset) setJournalPreset(fig.journalPreset);
          if (fig.editorState?.styles) {
            setStyles(s => ({ ...s, ...fig.editorState.styles }));
          }
          if (fig.editorState?.annotations) {
            setAnnotations(fig.editorState.annotations);
          }
          if (fig.editorState?.columnMappings) {
            Object.entries(fig.editorState.columnMappings).forEach(([k, v]) => {
              setColumnMapping(k, v);
            });
          }
          if (fig.dataSnapshot?.headers && fig.dataSnapshot?.rows && fig.dataSnapshot.rows.length > 0) {
            const cols = fig.dataSnapshot.headers.map((h) => ({
              name: h,
              inferredType: "text" as const,
              confidence: 1,
              uniqueCount: 0,
              nullCount: 0,
              totalCount: fig.dataSnapshot.rows.length,
              sampleValues: [],
            }));

            setParsedData({
              headers: fig.dataSnapshot.headers,
              rows: fig.dataSnapshot.rows,
              rowCount: fig.dataSnapshot.rows.length,
              columns: cols,
              fileName: fig.dataSnapshot.fileName || "loaded_figure_data.csv",
              parseErrors: [],
            });
          }
        }
      } catch (err) {
        console.error("Failed to rehydrate saved figure:", err);
      }
    }
    loadFigure();
  }, [currentFigId]);

  const isPedigree = chartType === "pedigree-tree" || chartType === "pedigree";
  const isLollipop = chartType === "mutation-lollipop" || chartType === "lollipop";
  const isHeatmap = chartType === "heatmap" || chartType === "clustered-heatmap";
  const isComparison = chartType === "bar-chart" || chartType === "box-plot" || chartType === "violin-plot";
  const isGenomicOrOutlier = chartType === "volcano-plot" || chartType === "manhattan-plot" || chartType === "mutation-lollipop" || chartType === "scatter-plot";
  const isCartesian = !isPedigree && !isHeatmap;

  const handleAutoFitMargins = () => {
    if (isPedigree) {
      setStyles(s => ({ ...s, marginTop: 50, marginRight: 35, marginBottom: 45, marginLeft: 55, symbolSize: 32 }));
    } else if (isHeatmap) {
      setStyles(s => ({ ...s, marginTop: 45, marginRight: 80, marginBottom: 80, marginLeft: 80 }));
    } else if (chartType === "forest-plot") {
      setStyles(s => ({ ...s, marginTop: 35, marginRight: 140, marginBottom: 50, marginLeft: 120 }));
    } else {
      setStyles(s => ({ ...s, marginTop: 45, marginRight: 30, marginBottom: 55, marginLeft: 65 }));
    }
  };

  // Template definition from Registry
  const activeTemplateConfig = useMemo(() => {
    return TemplateRegistry.getById(chartType);
  }, [chartType]);

  const requiredSlots = useMemo(() => {
    return activeTemplateConfig?.dataRequirements?.requiredSlots || [];
  }, [activeTemplateConfig]);

  const optionalSlots = useMemo(() => {
    return activeTemplateConfig?.dataRequirements?.optionalSlots || [];
  }, [activeTemplateConfig]);

  // Rich Template-Aware Default Sample Dataset
  const templateDefaultData = useMemo(() => {
    return getTemplateDefaultData(chartType);
  }, [chartType]);

  const data = useMemo(() => {
    if (parsedData && parsedData.headers.length > 0 && parsedData.rows.length > 0) {
      return parsedData.rows.map((row) => {
        const obj: Record<string, unknown> = {};
        parsedData.headers.forEach((h, idx) => {
          obj[h] = row[idx];
        });
        return obj;
      });
    }
    return templateDefaultData;
  }, [parsedData, templateDefaultData]);

  const availableHeaders = useMemo(() => {
    if (parsedData && parsedData.headers.length > 0) {
      return parsedData.headers;
    }
    if (templateDefaultData.length > 0) {
      return Object.keys(templateDefaultData[0]);
    }
    return [];
  }, [parsedData, templateDefaultData]);

  // Auto-map slots when dataset headers or template changes
  useEffect(() => {
    if (!activeTemplateConfig) return;
    const hints = activeTemplateConfig.detectionRules?.columnNameHints || {};
    const allSlots = [...requiredSlots, ...optionalSlots];

    allSlots.forEach((slot) => {
      // If already validly mapped, keep it
      if (columnMappings[slot.name] && availableHeaders.includes(columnMappings[slot.name])) {
        return;
      }
      const slotHints: string[] = hints[slot.name] || [slot.name];
      const match = availableHeaders.find((h) =>
        slotHints.some((hint) => h.toLowerCase().includes(hint.toLowerCase())) ||
        h.toLowerCase().includes(slot.name.toLowerCase())
      );
      if (match) {
        setColumnMapping(slot.name, match);
      }
    });
  }, [activeTemplateConfig, availableHeaders, requiredSlots, optionalSlots]);

  const categoricalValues = useMemo(() => {
    const xKey = columnMappings.x || columnMappings.individualId || (availableHeaders.length > 0 ? availableHeaders[0] : "category");
    const vals = Array.from(new Set(data.map(d => String((d as any)[xKey] || "")).filter(Boolean)));
    return vals.length > 0 ? vals : ["Group 1", "Group 2"];
  }, [data, columnMappings, availableHeaders]);

  const featureValues = useMemo(() => {
    const labelKey = columnMappings.label || columnMappings.hgvsp || columnMappings.individualId || columnMappings.x || (availableHeaders.length > 0 ? availableHeaders[0] : "category");
    return Array.from(new Set(data.map(d => String((d as any)[labelKey] || "")).filter(Boolean)));
  }, [data, columnMappings, availableHeaders]);

  const columnSelectOptions = useMemo(() => {
    return availableHeaders.map((h) => ({
      value: h,
      label: h,
    }));
  }, [availableHeaders]);

  const colorSelectOptions = useMemo(() => {
    return [
      { value: "", label: "None (Default Accent)" },
      ...columnSelectOptions
    ];
  }, [columnSelectOptions]);

  const sanitizedFileName = useMemo(() => {
    return (figureTitle || "figure")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
  }, [figureTitle]);

  const handleAddBracket = () => {
    const g1 = bracketG1 || categoricalValues[0];
    const g2 = bracketG2 || categoricalValues[1] || categoricalValues[0];
    const newBracket: FigureAnnotation = {
      id: `bracket_${Date.now()}`,
      type: "bracket",
      group1: g1,
      group2: g2,
      yElevation: bracketElevation,
      label: bracketLabel || "***",
      color: "#1F2937",
      fontSize: 12,
    };
    setAnnotations(prev => [...prev, newBracket]);
  };

  const handlePinTopOutliers = () => {
    const pKey = columnMappings.y || "pvalue";
    const labelKey = columnMappings.label || columnMappings.x || "category";
    
    // Sort by lowest p-value or highest magnitude
    const sorted = [...data].sort((a: any, b: any) => {
      const vA = Number(a[pKey]) || 0;
      const vB = Number(b[pKey]) || 0;
      return vA - vB;
    }).slice(0, 3);

    const newPins: FigureAnnotation[] = sorted.map((row: any, idx) => ({
      id: `pin_${Date.now()}_${idx}`,
      type: "callout",
      featureId: String(row[labelKey] || `Hit ${idx + 1}`),
      customLabel: String(row[labelKey] || `Marker ${idx + 1}`),
      dx: idx % 2 === 0 ? 40 : -40,
      dy: -30 - idx * 12,
      color: "#0D7377",
      fontSize: 11,
    }));

    setAnnotations(prev => [...prev, ...newPins]);
  };

  const handleAddManualPin = () => {
    const feat = selectedFeatureToPin || featureValues[0];
    if (!feat) return;
    const newPin: FigureAnnotation = {
      id: `pin_${Date.now()}`,
      type: "callout",
      featureId: feat,
      customLabel: customPinLabel || feat,
      dx: 40,
      dy: -35,
      color: "#0D7377",
      fontSize: 11,
    };
    setAnnotations(prev => [...prev, newPin]);
    setCustomPinLabel("");
  };

  const handleAddTextLabel = () => {
    if (!customText.trim()) return;
    const newText: FigureAnnotation = {
      id: `text_${Date.now()}`,
      type: "text",
      text: customText.trim(),
      xPercent: textXPercent,
      yPercent: textYPercent,
      fontSize: 12,
      fontWeight: "bold",
      color: "#1F2937",
    };
    setAnnotations(prev => [...prev, newText]);
    setCustomText("");
  };

  const handleDeleteAnnotation = (id: string) => {
    setAnnotations(prev => prev.filter(a => a.id !== id));
  };

  const handleSaveFigure = async () => {
    setIsSaving(true);
    const idToSave = currentFigId || ('fig_' + Math.random().toString(36).substring(2, 9) + '_' + Date.now().toString(36));
    
    const figurePayload: SavedFigure = {
      id: idToSave,
      title: figureTitle || "Untitled Figure",
      templateId: chartType,
      journalPreset,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      dataSnapshot: {
        headers: availableHeaders,
        rows: parsedData?.rows || templateDefaultData.map(d => Object.values(d)),
        fileName: parsedData?.fileName || "figure_dataset.csv"
      },
      editorState: {
        columnMappings,
        styles,
        annotations,
        zoom
      }
    };

    try {
      const saved = await saveFigure(figurePayload);
      if (saved && saved.id) {
        setCurrentFigId(saved.id);
        if (typeof window !== "undefined" && !window.location.pathname.includes(saved.id)) {
          window.history.pushState(null, "", `/editor/${saved.id}`);
        }
      }
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 2500);
    } catch (err) {
      console.error("Save error:", err);
      alert("Failed to save figure. Please try again.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleExportPng = async () => {
    const svgEl = document.querySelector("main svg");
    if (!svgEl) {
      alert("No SVG chart found to export.");
      return;
    }
    setIsExporting(true);
    try {
      await exportSvgToPng(svgEl as SVGSVGElement, {
        fileName: `${sanitizedFileName}-${journalPreset}.png`,
        dpi: 300,
      });
    } catch (err) {
      console.error("Export failed:", err);
      alert("Failed to export figure. Please try again.");
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportPdf = async () => {
    const svgEl = document.querySelector("main svg");
    if (!svgEl) return;
    setIsExporting(true);
    try {
      await exportToPdf(svgEl as SVGSVGElement, `${sanitizedFileName}-${journalPreset}.pdf`);
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportSvg = () => {
    const svgEl = document.querySelector("main svg");
    if (!svgEl) return;
    exportToSvg(svgEl as SVGSVGElement, `${sanitizedFileName}-${journalPreset}.svg`);
  };

  return (
    <div className="flex flex-col h-screen w-full bg-[#FAFAF8] text-gray-900 font-sans overflow-hidden">
      {/* Top Toolbar */}
      <header className="h-14 flex items-center justify-between px-5 border-b border-gray-200 bg-white shadow-xs z-20 flex-shrink-0">
        {/* Left: Title & History */}
        <div className="flex items-center space-x-3">
          <EditableTitle 
            title={figureTitle || (currentFigId ? `Figure ${currentFigId}` : "New Figure")} 
            onChange={setFigureTitle} 
          />
          <div className="h-5 w-px bg-gray-200" />
          <div className="flex items-center space-x-1">
            <button 
              className="p-1.5 hover:bg-gray-100 text-gray-500 hover:text-gray-900 rounded-md transition-colors"
              title="Undo"
            >
              <Undo2 className="w-4 h-4" />
            </button>
            <button 
              className="p-1.5 hover:bg-gray-100 text-gray-500 hover:text-gray-900 rounded-md transition-colors"
              title="Redo"
            >
              <Redo2 className="w-4 h-4" />
            </button>
          </div>
        </div>
        
        {/* Right: Controls, Save & Exports */}
        <div className="flex items-center space-x-3">
          {/* Save Figure Button */}
          <button
            onClick={handleSaveFigure}
            disabled={isSaving}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold shadow-xs transition-all flex items-center gap-1.5 ${
              saveSuccess 
                ? 'bg-emerald-600 text-white' 
                : 'bg-[#0D7377]/10 text-[#0D7377] hover:bg-[#0D7377]/20 border border-[#0D7377]/30'
            }`}
            title="Save figure to workspace"
          >
            {isSaving ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Saving...</span>
              </>
            ) : saveSuccess ? (
              <>
                <Check className="w-3.5 h-3.5" />
                <span>Saved!</span>
              </>
            ) : (
              <>
                <Save className="w-3.5 h-3.5" />
                <span>Save Figure</span>
              </>
            )}
          </button>

          <div className="h-5 w-px bg-gray-200" />

          {/* Journal Preset Dropdown */}
          <div className="w-56">
            <CustomSelect
              size="sm"
              value={journalPreset}
              onChange={setJournalPreset}
              options={JOURNAL_PRESETS}
            />
          </div>

          {/* Zoom Controls Pill */}
          <div className="flex items-center border border-gray-200 rounded-lg bg-gray-50 px-1 py-0.5 text-xs text-gray-600 shadow-xs">
            <button 
              onClick={() => setZoom(z => Math.max(50, z - 10))} 
              className="p-1 hover:text-gray-900 hover:bg-white rounded transition-colors"
              title="Zoom out"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="px-2 font-mono font-medium text-gray-700 min-w-[38px] text-center">
              {zoom}%
            </span>
            <button 
              onClick={() => setZoom(z => Math.min(200, z + 10))} 
              className="p-1 hover:text-gray-900 hover:bg-white rounded transition-colors"
              title="Zoom in"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            <button 
              onClick={() => setZoom(100)} 
              className="p-1 hover:text-gray-900 hover:bg-white rounded transition-colors ml-0.5 text-gray-400 hover:text-gray-700"
              title="Reset zoom to 100%"
            >
              <RotateCcw className="w-3 h-3" />
            </button>
          </div>
          
          {/* Export Suite Buttons */}
          <div className="flex items-center gap-1 pl-1">
            <button 
              onClick={handleExportPdf}
              disabled={isExporting}
              className="border border-gray-200 hover:border-[#0D7377] text-gray-700 hover:text-[#0D7377] bg-white px-2.5 py-1.5 rounded-lg text-xs font-semibold hover:bg-[#0D7377]/5 transition-all shadow-xs disabled:opacity-50"
              title="Export as vector PDF"
            >
              PDF
            </button>
            <button 
              onClick={handleExportSvg}
              disabled={isExporting}
              className="border border-gray-200 hover:border-[#0D7377] text-gray-700 hover:text-[#0D7377] bg-white px-2.5 py-1.5 rounded-lg text-xs font-semibold hover:bg-[#0D7377]/5 transition-all shadow-xs disabled:opacity-50"
              title="Export as raw vector SVG"
            >
              SVG
            </button>
            <button 
              onClick={handleExportPng}
              disabled={isExporting}
              className="bg-[#0D7377] hover:bg-[#0b5a5d] text-white px-3 py-1.5 rounded-lg text-xs font-semibold shadow-sm transition-all flex items-center gap-1.5 disabled:opacity-50"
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
                  <span>300 DPI</span>
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main Studio Body: Side Panel + Center Canvas */}
      <div className="flex flex-1 overflow-hidden relative">
        {/* Left Properties Panel */}
        <aside className="w-84 flex-shrink-0 bg-white border-r border-gray-200 flex flex-col shadow-xs z-10">
          {/* Tabs Header */}
          <div className="flex items-center border-b border-gray-200 bg-gray-50/70 px-2 pt-2 gap-1 overflow-x-auto select-none">
            <button
              onClick={() => setActiveTab("data")}
              className={`px-3 py-2 text-xs font-semibold border-b-2 rounded-t transition-colors flex items-center gap-1.5 whitespace-nowrap ${
                activeTab === "data"
                  ? "border-[#0D7377] text-[#0D7377] bg-white"
                  : "border-transparent text-gray-500 hover:text-gray-800"
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Data</span>
            </button>
            <button
              onClick={() => setActiveTab("axes")}
              className={`px-3 py-2 text-xs font-semibold border-b-2 rounded-t transition-colors flex items-center gap-1.5 whitespace-nowrap ${
                activeTab === "axes"
                  ? "border-[#0D7377] text-[#0D7377] bg-white"
                  : "border-transparent text-gray-500 hover:text-gray-800"
              }`}
            >
              <Ruler className="w-3.5 h-3.5" />
              <span>{isPedigree ? "Structure" : isHeatmap ? "Dimensions" : isLollipop ? "Residues & Y" : "Axes & Ticks"}</span>
            </button>
            <button
              onClick={() => setActiveTab("marks")}
              className={`px-3 py-2 text-xs font-semibold border-b-2 rounded-t transition-colors flex items-center gap-1.5 whitespace-nowrap ${
                activeTab === "marks"
                  ? "border-[#0D7377] text-[#0D7377] bg-white"
                  : "border-transparent text-gray-500 hover:text-gray-800"
              }`}
            >
              <Paintbrush className="w-3.5 h-3.5" />
              <span>{isPedigree ? "Symbols & Lines" : "Marks"}</span>
            </button>
            <button
              onClick={() => setActiveTab("lines")}
              className={`px-3 py-2 text-xs font-semibold border-b-2 rounded-t transition-colors flex items-center gap-1.5 whitespace-nowrap ${
                activeTab === "lines"
                  ? "border-[#0D7377] text-[#0D7377] bg-white"
                  : "border-transparent text-gray-500 hover:text-gray-800"
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Annotations</span>
            </button>
            <button
              onClick={() => setActiveTab("canvas")}
              className={`px-3 py-2 text-xs font-semibold border-b-2 rounded-t transition-colors flex items-center gap-1.5 whitespace-nowrap ${
                activeTab === "canvas"
                  ? "border-[#0D7377] text-[#0D7377] bg-white"
                  : "border-transparent text-gray-500 hover:text-gray-800"
              }`}
            >
              <Maximize2 className="w-3.5 h-3.5" />
              <span>Margins</span>
            </button>
          </div>

          {/* Tab Content Area */}
          <div className="flex-1 overflow-y-auto p-5 space-y-6">
            {/* TAB 1: DATA MAPPING */}
            {activeTab === "data" && (
              <div className="space-y-5">
                <section className="space-y-2">
                  <label className="text-xs font-semibold uppercase tracking-wider text-gray-500 block">
                    Chart Template
                  </label>
                  <CustomSelect 
                    value={chartType} 
                    onChange={setChartType}
                    options={CHART_TYPES}
                  />
                </section>

                <section className="space-y-3 pt-2 border-t border-gray-100">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wider text-gray-500 block">
                      Slot Mapping
                    </span>
                    <span className="text-[10px] text-[#0D7377] font-semibold bg-[#0D7377]/10 px-2 py-0.5 rounded">
                      {activeTemplateConfig?.name || "Dynamic"}
                    </span>
                  </div>

                  {/* Render Required Slots */}
                  {requiredSlots.map((slot) => (
                    <div key={slot.name}>
                      <label className="text-xs font-medium text-gray-700 block mb-1">
                        {slot.label} <span className="text-red-500 font-bold">*</span>
                      </label>
                      <CustomSelect 
                        value={columnMappings[slot.name] || ""}
                        onChange={(val) => setColumnMapping(slot.name, val)}
                        options={columnSelectOptions}
                        placeholder={`Select ${slot.label}...`}
                        size="sm"
                      />
                    </div>
                  ))}

                  {/* Render Optional Slots */}
                  {optionalSlots.map((slot) => (
                    <div key={slot.name}>
                      <label className="text-xs font-medium text-gray-600 block mb-1">
                        {slot.label} <span className="text-gray-400 text-[10px]">(Optional)</span>
                      </label>
                      <CustomSelect 
                        value={columnMappings[slot.name] || ""}
                        onChange={(val) => setColumnMapping(slot.name, val)}
                        options={[
                          { value: "", label: "None / Default" },
                          ...columnSelectOptions
                        ]}
                        placeholder="None (Auto)"
                        size="sm"
                      />
                    </div>
                  ))}

                  {/* Fallback if no template slots defined */}
                  {requiredSlots.length === 0 && optionalSlots.length === 0 && (
                    <>
                      <div>
                        <label className="text-xs font-medium text-gray-600 block mb-1">X Axis Column</label>
                        <CustomSelect 
                          value={columnMappings.x || ""}
                          onChange={(val) => setColumnMapping("x", val)}
                          options={columnSelectOptions}
                          placeholder="Select X column..."
                          size="sm"
                        />
                      </div>
                      <div>
                        <label className="text-xs font-medium text-gray-600 block mb-1">Y Axis Column</label>
                        <CustomSelect 
                          value={columnMappings.y || ""}
                          onChange={(val) => setColumnMapping("y", val)}
                          options={columnSelectOptions}
                          placeholder="Select Y column..."
                          size="sm"
                        />
                      </div>
                    </>
                  )}
                </section>
              </div>
            )}

            {/* TAB 2: STRUCTURE & AXES */}
            {activeTab === "axes" && (
              <div className="space-y-6">
                {isPedigree ? (
                  /* Pedigree Structure Controls */
                  <section className="space-y-3 bg-gray-50/70 p-3.5 rounded-xl border border-gray-100">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-gray-800 uppercase tracking-wide">Family Lineage Tiers</span>
                      <span className="text-[10px] text-[#0D7377] font-semibold bg-[#0D7377]/10 px-2 py-0.5 rounded">NSGC Standard</span>
                    </div>
                    <div className="space-y-2 pt-1 text-xs text-gray-600">
                      <p className="text-[11px] leading-relaxed">
                        Topological generational depth clusters individuals by generation (<span className="font-serif font-bold text-gray-800">I, II, III</span>) with marriage and sibling drop lines.
                      </p>
                    </div>
                    <div className="pt-2 border-t border-gray-200/60 space-y-2.5">
                      <label className="flex items-center justify-between text-xs font-medium text-gray-700 cursor-pointer">
                        <span>Show NSGC Symbol Legend</span>
                        <input 
                          type="checkbox" 
                          checked={styles.showLegend !== false} 
                          onChange={(e) => setStyles(s => ({ ...s, showLegend: e.target.checked }))}
                          className="rounded border-gray-300 text-[#0D7377] focus:ring-[#0D7377] w-4 h-4 cursor-pointer" 
                        />
                      </label>
                    </div>
                  </section>
                ) : isHeatmap ? (
                  /* Heatmap Dimension Controls */
                  <section className="space-y-3 bg-gray-50/70 p-3.5 rounded-xl border border-gray-100">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-gray-800 uppercase tracking-wide">Matrix Labels</span>
                      <span className="text-[10px] text-gray-400 font-mono">2D Matrix</span>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-[11px] text-gray-600 block mb-1">X Label Size ({styles.xTickFontSize || 11}px)</label>
                        <input 
                          type="range" min="8" max="16" 
                          value={styles.xTickFontSize || 11}
                          onChange={(e) => setStyles(s => ({ ...s, xTickFontSize: parseInt(e.target.value) }))}
                          className="w-full accent-[#0D7377]"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] text-gray-600 block mb-1">Y Label Size ({styles.yTickFontSize || 11}px)</label>
                        <input 
                          type="range" min="8" max="16" 
                          value={styles.yTickFontSize || 11}
                          onChange={(e) => setStyles(s => ({ ...s, yTickFontSize: parseInt(e.target.value) }))}
                          className="w-full accent-[#0D7377]"
                        />
                      </div>
                    </div>
                  </section>
                ) : isLollipop ? (
                  /* Mutation Lollipop Axis Controls */
                  <section className="space-y-3 bg-gray-50/70 p-3.5 rounded-xl border border-gray-100">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-gray-800 uppercase tracking-wide">Protein Track & Y-Axis</span>
                      <span className="text-[10px] text-gray-400 font-mono">Residues</span>
                    </div>
                    <div>
                      <label className="text-xs font-medium text-gray-600 block mb-1">Y-Axis Title</label>
                      <input 
                        type="text" 
                        value={styles.yAxisTitle || "Mutation Recurrence"} 
                        onChange={(e) => setStyles(s => ({ ...s, yAxisTitle: e.target.value }))}
                        className="w-full bg-white border border-gray-200 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:border-[#0D7377]"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <div>
                        <label className="text-[11px] text-gray-600 block mb-1">Y Tick Size ({styles.yTickFontSize || 11}px)</label>
                        <input 
                          type="range" min="8" max="16" 
                          value={styles.yTickFontSize || 11}
                          onChange={(e) => setStyles(s => ({ ...s, yTickFontSize: parseInt(e.target.value) }))}
                          className="w-full accent-[#0D7377]"
                        />
                      </div>
                    </div>
                  </section>
                ) : (
                  /* Standard Cartesian X/Y Axis Controls */
                  <>
                    <section className="space-y-3 bg-gray-50/70 p-3.5 rounded-xl border border-gray-100">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-gray-800 uppercase tracking-wide">X Axis</span>
                        <span className="text-[10px] text-gray-400 font-mono">Horizontal</span>
                      </div>
                      <div>
                        <label className="text-xs font-medium text-gray-600 block mb-1">Custom Title</label>
                        <input 
                          type="text" 
                          value={styles.xAxisTitle || ""} 
                          onChange={(e) => setStyles(s => ({ ...s, xAxisTitle: e.target.value }))}
                          placeholder="e.g. Log2 Fold Change"
                          className="w-full bg-white border border-gray-200 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:border-[#0D7377]"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="text-[11px] text-gray-600 block mb-1">Label Size ({styles.xAxisFontSize || 12}px)</label>
                          <input 
                            type="range" min="10" max="20" 
                            value={styles.xAxisFontSize || 12}
                            onChange={(e) => setStyles(s => ({ ...s, xAxisFontSize: parseInt(e.target.value) }))}
                            className="w-full accent-[#0D7377]"
                          />
                        </div>
                        <div>
                          <label className="text-[11px] text-gray-600 block mb-1">Label Color</label>
                          <div className="flex items-center gap-2">
                            <input 
                              type="color" 
                              value={styles.xAxisColor || "#374151"}
                              onChange={(e) => setStyles(s => ({ ...s, xAxisColor: e.target.value }))}
                              className="w-6 h-6 rounded cursor-pointer border border-gray-200"
                            />
                            <span className="text-xs font-mono text-gray-500">{styles.xAxisColor || "#374151"}</span>
                          </div>
                        </div>
                      </div>
                      <div className="pt-2 border-t border-gray-200/60">
                        <label className="text-xs font-medium text-gray-700 block mb-1.5">X Tick Rotation</label>
                        <div className="grid grid-cols-4 gap-1">
                          {[
                            { label: "0°", val: 0 },
                            { label: "-35°", val: -35 },
                            { label: "-45°", val: -45 },
                            { label: "-90°", val: -90 },
                          ].map((item) => (
                            <button
                              key={item.val}
                              onClick={() => setStyles(s => ({ ...s, xTickRotation: item.val }))}
                              className={`py-1 text-xs rounded border transition-colors ${
                                (styles.xTickRotation ?? 0) === item.val
                                  ? "bg-[#0D7377] text-white border-[#0D7377]"
                                  : "bg-white text-gray-600 border-gray-200 hover:bg-gray-50"
                              }`}
                            >
                              {item.label}
                            </button>
                          ))}
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-2 pt-1">
                        <div>
                          <label className="text-[11px] text-gray-600 block mb-1">Tick Size ({styles.xTickFontSize || 11}px)</label>
                          <input 
                            type="range" min="8" max="16" 
                            value={styles.xTickFontSize || 11}
                            onChange={(e) => setStyles(s => ({ ...s, xTickFontSize: parseInt(e.target.value) }))}
                            className="w-full accent-[#0D7377]"
                          />
                        </div>
                        <div>
                          <label className="text-[11px] text-gray-600 block mb-1">Tick Color</label>
                          <div className="flex items-center gap-2">
                            <input 
                              type="color" 
                              value={styles.xTickColor || "#4B5563"}
                              onChange={(e) => setStyles(s => ({ ...s, xTickColor: e.target.value }))}
                              className="w-6 h-6 rounded cursor-pointer border border-gray-200"
                            />
                            <span className="text-xs font-mono text-gray-500">{styles.xTickColor || "#4B5563"}</span>
                          </div>
                        </div>
                      </div>
                    </section>

                    <section className="space-y-3 bg-gray-50/70 p-3.5 rounded-xl border border-gray-100">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-gray-800 uppercase tracking-wide">Y Axis</span>
                        <span className="text-[10px] text-gray-400 font-mono">Vertical</span>
                      </div>
                      <div>
                        <label className="text-xs font-medium text-gray-600 block mb-1">Custom Title</label>
                        <input 
                          type="text" 
                          value={styles.yAxisTitle || ""} 
                          onChange={(e) => setStyles(s => ({ ...s, yAxisTitle: e.target.value }))}
                          placeholder="e.g. -Log10 P-Value"
                          className="w-full bg-white border border-gray-200 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:border-[#0D7377]"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="text-[11px] text-gray-600 block mb-1">Label Size ({styles.yAxisFontSize || 12}px)</label>
                          <input 
                            type="range" min="10" max="20" 
                            value={styles.yAxisFontSize || 12}
                            onChange={(e) => setStyles(s => ({ ...s, yAxisFontSize: parseInt(e.target.value) }))}
                            className="w-full accent-[#0D7377]"
                          />
                        </div>
                        <div>
                          <label className="text-[11px] text-gray-600 block mb-1">Label Color</label>
                          <div className="flex items-center gap-2">
                            <input 
                              type="color" 
                              value={styles.yAxisColor || "#374151"}
                              onChange={(e) => setStyles(s => ({ ...s, yAxisColor: e.target.value }))}
                              className="w-6 h-6 rounded cursor-pointer border border-gray-200"
                            />
                            <span className="text-xs font-mono text-gray-500">{styles.yAxisColor || "#374151"}</span>
                          </div>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-2 pt-2 border-t border-gray-200/60">
                        <div>
                          <label className="text-[11px] text-gray-600 block mb-1">Tick Size ({styles.yTickFontSize || 11}px)</label>
                          <input 
                            type="range" min="8" max="16" 
                            value={styles.yTickFontSize || 11}
                            onChange={(e) => setStyles(s => ({ ...s, yTickFontSize: parseInt(e.target.value) }))}
                            className="w-full accent-[#0D7377]"
                          />
                        </div>
                        <div>
                          <label className="text-[11px] text-gray-600 block mb-1">Tick Color</label>
                          <div className="flex items-center gap-2">
                            <input 
                              type="color" 
                              value={styles.yTickColor || "#4B5563"}
                              onChange={(e) => setStyles(s => ({ ...s, yTickColor: e.target.value }))}
                              className="w-6 h-6 rounded cursor-pointer border border-gray-200"
                            />
                            <span className="text-xs font-mono text-gray-500">{styles.yTickColor || "#4B5563"}</span>
                          </div>
                        </div>
                      </div>
                    </section>
                  </>
                )}
              </div>
            )}

            {/* TAB 3: MARKS & GEOMETRY */}
            {activeTab === "marks" && (
              <div className="space-y-5">
                <section className="space-y-3">
                  <label className="text-xs font-semibold uppercase tracking-wider text-gray-500 block">
                    Color Palette
                  </label>
                  <PalettePicker 
                    selectedId={(styles as any).paletteId} 
                    onSelect={(id, colors) => setStyles(s => ({ ...s, paletteId: id, colors }))} 
                  />
                </section>

                <section className="space-y-4 pt-3 border-t border-gray-100">
                  <span className="text-xs font-semibold uppercase tracking-wider text-gray-500 block">
                    Geometry Refinement
                  </span>

                  {isPedigree ? (
                    /* Pedigree Specific Mark Controls */
                    <div className="space-y-4">
                      <div>
                        <div className="flex justify-between items-center mb-1">
                          <label className="text-xs font-medium text-gray-600">NSGC Symbol Size</label>
                          <span className="text-xs font-mono text-gray-500">{styles.symbolSize || 32}px</span>
                        </div>
                        <input 
                          type="range" min="18" max="48" 
                          value={styles.symbolSize || 32}
                          onChange={(e) => setStyles(s => ({ ...s, symbolSize: parseInt(e.target.value) }))}
                          className="w-full accent-[#0D7377]"
                        />
                      </div>

                      <div>
                        <div className="flex justify-between items-center mb-1">
                          <label className="text-xs font-medium text-gray-600">Line Thickness</label>
                          <span className="text-xs font-mono text-gray-500">{styles.lineWidth || 2}px</span>
                        </div>
                        <input 
                          type="range" min="1" max="4" 
                          value={styles.lineWidth || 2}
                          onChange={(e) => setStyles(s => ({ ...s, lineWidth: parseInt(e.target.value) }))}
                          className="w-full accent-[#0D7377]"
                        />
                      </div>

                      <div className="space-y-2.5 pt-2 border-t border-gray-100">
                        <label className="flex items-center justify-between text-xs font-medium text-gray-700 cursor-pointer">
                          <span>Show Genotype Sub-labels</span>
                          <input 
                            type="checkbox" 
                            checked={styles.showGenotypes !== false} 
                            onChange={(e) => setStyles(s => ({ ...s, showGenotypes: e.target.checked }))}
                            className="rounded border-gray-300 text-[#0D7377] focus:ring-[#0D7377] w-4 h-4 cursor-pointer" 
                          />
                        </label>
                        <label className="flex items-center justify-between text-xs font-medium text-gray-700 cursor-pointer">
                          <span>Show Age & Phenotypes</span>
                          <input 
                            type="checkbox" 
                            checked={styles.showPhenotypes !== false} 
                            onChange={(e) => setStyles(s => ({ ...s, showPhenotypes: e.target.checked }))}
                            className="rounded border-gray-300 text-[#0D7377] focus:ring-[#0D7377] w-4 h-4 cursor-pointer" 
                          />
                        </label>
                      </div>
                    </div>
                  ) : isLollipop ? (
                    /* Mutation Lollipop Specific Mark Controls */
                    <div className="space-y-4">
                      <div>
                        <div className="flex justify-between items-center mb-1">
                          <label className="text-xs font-medium text-gray-600">Lollipop Head Radius</label>
                          <span className="text-xs font-mono text-gray-500">{styles.pointRadius || 5}px</span>
                        </div>
                        <input 
                          type="range" min="3" max="10" 
                          value={styles.pointRadius || 5}
                          onChange={(e) => setStyles(s => ({ ...s, pointRadius: parseInt(e.target.value) }))}
                          className="w-full accent-[#0D7377]"
                        />
                      </div>
                      <div>
                        <div className="flex justify-between items-center mb-1">
                          <label className="text-xs font-medium text-gray-600">Pin Thickness</label>
                          <span className="text-xs font-mono text-gray-500">{styles.lineWidth || 2}px</span>
                        </div>
                        <input 
                          type="range" min="1" max="4" 
                          value={styles.lineWidth || 2}
                          onChange={(e) => setStyles(s => ({ ...s, lineWidth: parseInt(e.target.value) }))}
                          className="w-full accent-[#0D7377]"
                        />
                      </div>
                    </div>
                  ) : (
                    /* General Mark Controls */
                    <div className="space-y-4">
                      {/* Point Radius (for scatter, volcano, etc.) */}
                      {(isGenomicOrOutlier || chartType === "scatter-plot") && (
                        <div>
                          <div className="flex justify-between items-center mb-1">
                            <label className="text-xs font-medium text-gray-600">Point Radius</label>
                            <span className="text-xs font-mono text-gray-500">{styles.pointRadius || 4}px</span>
                          </div>
                          <input 
                            type="range" min="2" max="12" 
                            value={styles.pointRadius || 4}
                            onChange={(e) => setStyles(s => ({ ...s, pointRadius: parseInt(e.target.value) }))}
                            className="w-full accent-[#0D7377]"
                          />
                        </div>
                      )}

                      {/* Point Opacity */}
                      {(isGenomicOrOutlier || chartType === "scatter-plot" || chartType === "violin-plot") && (
                        <div>
                          <div className="flex justify-between items-center mb-1">
                            <label className="text-xs font-medium text-gray-600">Point Opacity (Alpha)</label>
                            <span className="text-xs font-mono text-gray-500">{Math.round((styles.pointOpacity ?? 0.8) * 100)}%</span>
                          </div>
                          <input 
                            type="range" min="20" max="100" 
                            value={Math.round((styles.pointOpacity ?? 0.8) * 100)}
                            onChange={(e) => setStyles(s => ({ ...s, pointOpacity: parseInt(e.target.value) / 100 }))}
                            className="w-full accent-[#0D7377]"
                          />
                        </div>
                      )}

                      {/* Bar Radius */}
                      {chartType === "bar-chart" && (
                        <div>
                          <div className="flex justify-between items-center mb-1">
                            <label className="text-xs font-medium text-gray-600">Bar Corner Radius</label>
                            <span className="text-xs font-mono text-gray-500">{styles.barRadius || 3}px</span>
                          </div>
                          <input 
                            type="range" min="0" max="8" 
                            value={styles.barRadius || 3}
                            onChange={(e) => setStyles(s => ({ ...s, barRadius: parseInt(e.target.value) }))}
                            className="w-full accent-[#0D7377]"
                          />
                        </div>
                      )}

                      {/* Line Width */}
                      {(chartType === "line-chart" || chartType === "kaplan-meier" || chartType === "roc-curve" || chartType === "forest-plot") && (
                        <div>
                          <div className="flex justify-between items-center mb-1">
                            <label className="text-xs font-medium text-gray-600">Line Width</label>
                            <span className="text-xs font-mono text-gray-500">{styles.lineWidth || 2}px</span>
                          </div>
                          <input 
                            type="range" min="1" max="5" 
                            value={styles.lineWidth || 2}
                            onChange={(e) => setStyles(s => ({ ...s, lineWidth: parseInt(e.target.value) }))}
                            className="w-full accent-[#0D7377]"
                          />
                        </div>
                      )}
                    </div>
                  )}
                </section>
              </div>
            )}

            {/* TAB 4: LINES & ANNOTATIONS */}
            {activeTab === "lines" && (
              <div className="space-y-6">
                {/* 1. Statistical Significance Brackets (Comparison Charts Only) */}
                {isComparison && (
                  <section className="space-y-3 bg-gray-50/70 p-3.5 rounded-xl border border-gray-100">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-gray-800 uppercase tracking-wide flex items-center gap-1.5">
                        <Tag className="w-3.5 h-3.5 text-[#0D7377]" />
                        <span>Significance Brackets</span>
                      </span>
                      <span className="text-[10px] text-gray-400 font-mono">P-Value</span>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-[11px] text-gray-600 block mb-1">Group 1 (Left)</label>
                        <select
                          value={bracketG1 || categoricalValues[0]}
                          onChange={(e) => setBracketG1(e.target.value)}
                          className="w-full bg-white border border-gray-200 rounded px-2 py-1 text-xs text-gray-700"
                        >
                          {categoricalValues.map(v => (
                            <option key={v} value={v}>{v}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="text-[11px] text-gray-600 block mb-1">Group 2 (Right)</label>
                        <select
                          value={bracketG2 || categoricalValues[1] || categoricalValues[0]}
                          onChange={(e) => setBracketG2(e.target.value)}
                          className="w-full bg-white border border-gray-200 rounded px-2 py-1 text-xs text-gray-700"
                        >
                          {categoricalValues.map(v => (
                            <option key={v} value={v}>{v}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="text-[11px] text-gray-600 block mb-1">Significance Notation</label>
                      <div className="grid grid-cols-4 gap-1 mb-2">
                        {["***", "**", "*", "ns"].map((p) => (
                          <button
                            key={p}
                            type="button"
                            onClick={() => setBracketLabel(p)}
                            className={`py-1 text-xs font-semibold rounded border transition-colors ${
                              bracketLabel === p 
                                ? "bg-[#0D7377] text-white border-[#0D7377]" 
                                : "bg-white text-gray-700 border-gray-200 hover:bg-gray-50"
                            }`}
                          >
                            {p}
                          </button>
                        ))}
                      </div>
                      <input
                        type="text"
                        value={bracketLabel}
                        onChange={(e) => setBracketLabel(e.target.value)}
                        placeholder="e.g. p = 0.002"
                        className="w-full bg-white border border-gray-200 rounded px-2 py-1 text-xs focus:outline-none focus:border-[#0D7377]"
                      />
                    </div>

                    <div>
                      <div className="flex justify-between text-[11px] text-gray-600 mb-1">
                        <span>Elevation Above Bars</span>
                        <span className="font-mono">{bracketElevation}px</span>
                      </div>
                      <input
                        type="range"
                        min="10"
                        max="120"
                        value={bracketElevation}
                        onChange={(e) => setBracketElevation(parseInt(e.target.value))}
                        className="w-full accent-[#0D7377]"
                      />
                    </div>

                    <button
                      onClick={handleAddBracket}
                      className="w-full py-1.5 bg-[#0D7377]/10 hover:bg-[#0D7377]/20 text-[#0D7377] text-xs font-semibold rounded-lg border border-[#0D7377]/30 transition-colors flex items-center justify-center gap-1.5"
                    >
                      <span>+ Add P-Value Bracket</span>
                    </button>
                  </section>
                )}

                {/* 2. Feature Callout Pins (Genomic/Scatter Only) */}
                {isGenomicOrOutlier && (
                  <section className="space-y-3 bg-gray-50/70 p-3.5 rounded-xl border border-gray-100">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-gray-800 uppercase tracking-wide flex items-center gap-1.5">
                        <Pin className="w-3.5 h-3.5 text-[#0D7377]" />
                        <span>Feature Callout Pins</span>
                      </span>
                      <span className="text-[10px] text-gray-400 font-mono">Outliers</span>
                    </div>

                    <button
                      onClick={handlePinTopOutliers}
                      className="w-full py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-semibold rounded-lg border border-amber-200 transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Zap className="w-3.5 h-3.5 text-amber-600" />
                      <span>⚡ Pin Top 3 Outliers</span>
                    </button>

                    <div className="space-y-2 pt-2 border-t border-gray-200/60">
                      <label className="text-[11px] text-gray-600 block">Manual Callout Pin</label>
                      <div className="flex gap-2">
                        <select
                          value={selectedFeatureToPin || featureValues[0]}
                          onChange={(e) => setSelectedFeatureToPin(e.target.value)}
                          className="flex-1 bg-white border border-gray-200 rounded px-2 py-1 text-xs text-gray-700"
                        >
                          {featureValues.slice(0, 50).map(v => (
                            <option key={v} value={v}>{v}</option>
                          ))}
                        </select>
                        <button
                          onClick={handleAddManualPin}
                          className="px-3 py-1 bg-white border border-gray-200 hover:border-[#0D7377] text-gray-700 hover:text-[#0D7377] text-xs font-semibold rounded transition-colors"
                        >
                          + Pin
                        </button>
                      </div>
                    </div>
                  </section>
                )}

                {/* 3. Reference Cutoff Lines (Volcano / Manhattan / Cartesian) */}
                {isGenomicOrOutlier && (
                  <section className="space-y-3 bg-gray-50/70 p-3.5 rounded-xl border border-gray-100">
                    <label className="flex items-center justify-between text-xs font-bold text-gray-800 uppercase tracking-wide cursor-pointer">
                      <span>Cutoff & Threshold Lines</span>
                      <input 
                        type="checkbox" 
                        checked={styles.showThresholds || false} 
                        onChange={(e) => setStyles(s => ({ ...s, showThresholds: e.target.checked }))}
                        className="rounded border-gray-300 text-[#0D7377] focus:ring-[#0D7377] w-4 h-4 cursor-pointer" 
                      />
                    </label>

                    {styles.showThresholds && (
                      <div className="space-y-3 pt-2 border-t border-gray-200/60">
                        <div>
                          <label className="text-[11px] text-gray-600 block mb-1">Y Cutoff (e.g. 1.301 for p=0.05)</label>
                          <input 
                            type="number" 
                            step="0.1"
                            value={styles.thresholdY ?? 1.301} 
                            onChange={(e) => setStyles(s => ({ ...s, thresholdY: parseFloat(e.target.value) }))}
                            className="w-full bg-white border border-gray-200 rounded-lg px-2.5 py-1 text-xs"
                          />
                        </div>
                        <div>
                          <label className="text-[11px] text-gray-600 block mb-1">X Cutoff (e.g. ±1.0 for 2-Fold Change)</label>
                          <input 
                            type="number" 
                            step="0.1"
                            value={styles.thresholdX ?? 1.0} 
                            onChange={(e) => setStyles(s => ({ ...s, thresholdX: parseFloat(e.target.value) }))}
                            className="w-full bg-white border border-gray-200 rounded-lg px-2.5 py-1 text-xs"
                          />
                        </div>
                        <div className="flex items-center justify-between">
                          <label className="text-[11px] text-gray-600">Threshold Line Color</label>
                          <input 
                            type="color" 
                            value={styles.thresholdColor || "#EF4444"}
                            onChange={(e) => setStyles(s => ({ ...s, thresholdColor: e.target.value }))}
                            className="w-6 h-6 rounded cursor-pointer border border-gray-200"
                          />
                        </div>
                      </div>
                    )}
                  </section>
                )}

                {/* 4. Gridlines (Cartesian Charts Only) */}
                {isCartesian && (
                  <section className="space-y-3 bg-gray-50/70 p-3.5 rounded-xl border border-gray-100">
                    <label className="flex items-center justify-between text-xs font-medium text-gray-700 cursor-pointer">
                      <span>Show Gridlines</span>
                      <input 
                        type="checkbox" 
                        checked={styles.showGrid !== false} 
                        onChange={(e) => setStyles(s => ({ ...s, showGrid: e.target.checked }))}
                        className="rounded border-gray-300 text-[#0D7377] focus:ring-[#0D7377] w-4 h-4 cursor-pointer" 
                      />
                    </label>
                    {styles.showGrid !== false && (
                      <div className="grid grid-cols-2 gap-2 pt-2 border-t border-gray-200/60">
                        <div>
                          <label className="text-[11px] text-gray-600 block mb-1">Dash Style</label>
                          <select 
                            value={styles.gridStyle || "dashed"} 
                            onChange={(e) => setStyles(s => ({ ...s, gridStyle: e.target.value as any }))}
                            className="w-full bg-white border border-gray-200 rounded px-2 py-1 text-xs"
                          >
                            <option value="dashed">Dashed</option>
                            <option value="solid">Solid</option>
                          </select>
                        </div>
                        <div>
                          <label className="text-[11px] text-gray-600 block mb-1">Grid Color</label>
                          <input 
                            type="color" 
                            value={styles.gridColor || "#e5e7eb"}
                            onChange={(e) => setStyles(s => ({ ...s, gridColor: e.target.value }))}
                            className="w-6 h-6 rounded cursor-pointer border border-gray-200"
                          />
                        </div>
                      </div>
                    )}
                  </section>
                )}

                {/* 5. Manuscript Text Labels (Available for all charts) */}
                <section className="space-y-3 bg-gray-50/70 p-3.5 rounded-xl border border-gray-100">
                  <span className="text-xs font-bold text-gray-800 uppercase tracking-wide block">
                    Manuscript Text Annotation
                  </span>
                  <div className="space-y-2">
                    <input
                      type="text"
                      value={customText}
                      onChange={(e) => setCustomText(e.target.value)}
                      placeholder={isPedigree ? "e.g. Proband: c.5266dupC" : "e.g. Treated (+Inhibitor)"}
                      className="w-full bg-white border border-gray-200 rounded px-2.5 py-1 text-xs focus:outline-none focus:border-[#0D7377]"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <div className="flex justify-between text-[10px] text-gray-500 mb-0.5">
                          <span>X Position</span>
                          <span>{textXPercent}%</span>
                        </div>
                        <input 
                          type="range"
                          min="5"
                          max="95"
                          value={textXPercent}
                          onChange={(e) => setTextXPercent(parseInt(e.target.value))}
                          className="w-full accent-[#0D7377]"
                        />
                      </div>
                      <div>
                        <div className="flex justify-between text-[10px] text-gray-500 mb-0.5">
                          <span>Y Position</span>
                          <span>{textYPercent}%</span>
                        </div>
                        <input 
                          type="range"
                          min="5"
                          max="95"
                          value={textYPercent}
                          onChange={(e) => setTextYPercent(parseInt(e.target.value))}
                          className="w-full accent-[#0D7377]"
                        />
                      </div>
                    </div>
                    <button
                      onClick={handleAddTextLabel}
                      disabled={!customText.trim()}
                      className="w-full py-1 bg-white border border-gray-200 hover:border-[#0D7377] text-gray-700 hover:text-[#0D7377] text-xs font-semibold rounded disabled:opacity-50 transition-colors cursor-pointer"
                    >
                      + Add Text Label
                    </button>
                  </div>
                </section>

                {/* 6. Active Annotations List */}
                {annotations.length > 0 && (
                  <section className="space-y-2 bg-gray-50/70 p-3.5 rounded-xl border border-gray-100">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-gray-800 uppercase tracking-wide">
                        Active Annotations ({annotations.length})
                      </span>
                      <button
                        onClick={() => setAnnotations([])}
                        className="text-[10px] text-red-500 hover:underline cursor-pointer"
                      >
                        Clear All
                      </button>
                    </div>
                    <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                      {annotations.map((ann) => (
                        <div
                          key={ann.id}
                          className="flex items-center justify-between bg-white border border-gray-200/80 px-2.5 py-1.5 rounded-lg text-xs shadow-2xs"
                        >
                          <div className="flex items-center gap-1.5 truncate">
                            <span className="text-[9px] font-bold uppercase tracking-wider text-[#0D7377] bg-[#0D7377]/10 px-1.5 py-0.5 rounded">
                              {ann.type}
                            </span>
                            <span className="font-mono text-gray-700 text-[11px] truncate">
                              {ann.type === 'bracket' ? `${ann.group1} vs ${ann.group2} (${ann.label})` : 
                               ann.type === 'callout' ? (ann.customLabel || ann.featureId) : 
                               ann.type === 'text' ? ann.text : 'Region'}
                            </span>
                          </div>
                          <button
                            onClick={() => handleDeleteAnnotation(ann.id)}
                            className="p-1 text-gray-400 hover:text-red-600 rounded hover:bg-red-50 transition-colors ml-1 flex-shrink-0 cursor-pointer"
                            title="Delete annotation"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </section>
                )}

                {/* 7. Manuscript Panel Lettering */}
                <section className="space-y-2 bg-gray-50/70 p-3.5 rounded-xl border border-gray-100">
                  <label className="text-xs font-semibold text-gray-800 block">
                    Manuscript Panel Letter
                  </label>
                  <input 
                    type="text" 
                    value={styles.panelLetter || ""} 
                    onChange={(e) => setStyles(s => ({ ...s, panelLetter: e.target.value }))}
                    placeholder="e.g. (A), Fig 1B"
                    className="w-full bg-white border border-gray-200 rounded-lg px-2.5 py-1.5 text-xs font-mono focus:outline-none focus:border-[#0D7377]"
                  />
                  <span className="text-[11px] text-gray-400 block">Renders high-impact publication panel lettering at the top-left.</span>
                </section>
              </div>
            )}

            {/* TAB 5: CANVAS MARGINS & AUTO-FIT */}
            {activeTab === "canvas" && (
              <div className="space-y-5">
                {/* 1-Click Auto-Fit & Center Button */}
                <button
                  onClick={handleAutoFitMargins}
                  className="w-full py-2 bg-[#0D7377] hover:bg-[#0b5a5d] text-white text-xs font-semibold rounded-xl shadow-xs transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>⚡ Auto-Fit & Center Figure</span>
                </button>

                <section className="space-y-3 bg-gray-50/70 p-3.5 rounded-xl border border-gray-100">
                  <span className="text-xs font-bold text-gray-800 uppercase tracking-wide block">
                    Interactive Margins (px)
                  </span>
                  <div>
                    <div className="flex justify-between text-[11px] text-gray-600 mb-1">
                      <span>Top Margin</span>
                      <span className="font-mono">{styles.marginTop || 45}px</span>
                    </div>
                    <input 
                      type="range" min="15" max="100" 
                      value={styles.marginTop || 45}
                      onChange={(e) => setStyles(s => ({ ...s, marginTop: parseInt(e.target.value) }))}
                      className="w-full accent-[#0D7377]"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-[11px] text-gray-600 mb-1">
                      <span>Bottom Margin (Tick spacing)</span>
                      <span className="font-mono">{styles.marginBottom || 55}px</span>
                    </div>
                    <input 
                      type="range" min="20" max="140" 
                      value={styles.marginBottom || 55}
                      onChange={(e) => setStyles(s => ({ ...s, marginBottom: parseInt(e.target.value) }))}
                      className="w-full accent-[#0D7377]"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-[11px] text-gray-600 mb-1">
                      <span>Left Margin (Y axis label)</span>
                      <span className="font-mono">{styles.marginLeft || 65}px</span>
                    </div>
                    <input 
                      type="range" min="25" max="150" 
                      value={styles.marginLeft || 65}
                      onChange={(e) => setStyles(s => ({ ...s, marginLeft: parseInt(e.target.value) }))}
                      className="w-full accent-[#0D7377]"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-[11px] text-gray-600 mb-1">
                      <span>Right Margin</span>
                      <span className="font-mono">{styles.marginRight || 30}px</span>
                    </div>
                    <input 
                      type="range" min="15" max="150" 
                      value={styles.marginRight || 30}
                      onChange={(e) => setStyles(s => ({ ...s, marginRight: parseInt(e.target.value) }))}
                      className="w-full accent-[#0D7377]"
                    />
                  </div>
                </section>
              </div>
            )}
          </div>
        </aside>

        {/* Center Canvas Area */}
        <main className="flex-1 flex flex-col relative overflow-hidden bg-[#F4F4F1]">
          {/* Physical Dimensions Tag Banner */}
          <div className="px-4 py-2 bg-white/70 backdrop-blur-xs border-b border-gray-200/60 flex items-center justify-between text-xs text-gray-500">
            <span className="flex items-center gap-1.5 font-medium text-gray-700">
              <span className="w-2 h-2 rounded-full bg-[#0D7377]" />
              {JOURNAL_PRESETS.find(p => p.value === journalPreset)?.label.split('(')[0].trim() || 'Custom'} Preset
            </span>
            <span className="font-mono text-[11px] bg-gray-100 px-2 py-0.5 rounded text-gray-600 border border-gray-200/60">
              {JOURNAL_DIMENSIONS[journalPreset] || "85mm × 85mm"} • 300 DPI
            </span>
          </div>

          {/* Interactive Chart Canvas Viewport */}
          <div 
            className="flex-1 overflow-auto flex items-center justify-center p-8 relative"
            style={{
              backgroundImage: 'radial-gradient(#d1d5db 1.2px, transparent 1.2px)',
              backgroundSize: '24px 24px'
            }}
          >
            <div 
              style={{ 
                transform: `scale(${zoom / 100})`, 
                transformOrigin: "center center", 
                transition: "transform 0.15s ease-out" 
              }}
              className="bg-white rounded-xl shadow-xl border border-gray-200/80 p-5 transition-transform"
            >
              <ChartRenderer 
                templateId={chartType} 
                data={data} 
                config={{
                  ...currentTemplate,
                  title: figureTitle,
                  mappings: columnMappings,
                  showGrid: styles.showGrid !== false
                }} 
                styles={styles} 
                annotations={annotations}
                journalPreset={journalPreset} 
              />
            </div>
          </div>

          {/* Bottom Collapsible Data Preview Drawer */}
          <div className={`bg-white border-t border-gray-200 flex flex-col transition-all duration-200 z-10 shadow-lg ${
            isDataDrawerOpen ? 'h-64' : 'h-10'
          }`}>
            {/* Drawer Header */}
            <button
              onClick={() => setIsDataDrawerOpen(!isDataDrawerOpen)}
              className="px-4 h-10 border-b border-gray-100 flex justify-between items-center bg-gray-50 hover:bg-gray-100/80 transition-colors w-full text-left cursor-pointer select-none"
            >
              <div className="flex items-center gap-2">
                <Table2 className="w-4 h-4 text-[#0D7377]" />
                <span className="text-xs font-semibold text-gray-700">Data Source Preview</span>
                <span className="text-[11px] font-mono text-gray-500 bg-gray-200/80 px-2 py-0.5 rounded-full">
                  {data.length} records • {availableHeaders.length} columns
                </span>
              </div>
              <div className="flex items-center gap-1 text-xs text-gray-500">
                <span>{isDataDrawerOpen ? "Hide Data" : "Show Data"}</span>
                {isDataDrawerOpen ? (
                  <ChevronDown className="w-4 h-4 text-gray-500" />
                ) : (
                  <ChevronUp className="w-4 h-4 text-gray-500" />
                )}
              </div>
            </button>

            {/* Table Content */}
            {isDataDrawerOpen && (
              <div className="flex-1 overflow-auto p-3 bg-white">
                <table className="w-full text-xs text-left border-collapse">
                  <thead className="text-[11px] font-mono text-gray-500 uppercase bg-gray-50/80 sticky top-0 border-b border-gray-200">
                    <tr>
                      {availableHeaders.map(k => (
                        <th key={k} className="px-3 py-2 font-semibold tracking-wider">{k}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {data.slice(0, 100).map((row, i) => (
                      <tr key={i} className="hover:bg-gray-50/80 transition-colors">
                        {availableHeaders.map((header) => {
                          const val = (row as Record<string, any>)[header];
                          return (
                            <td key={header} className="px-3 py-1.5 font-mono text-gray-700 truncate max-w-[200px]">
                              {String(val !== undefined && val !== null ? val : "")}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
