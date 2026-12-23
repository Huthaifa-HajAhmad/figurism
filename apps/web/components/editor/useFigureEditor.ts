import { useEffect, useMemo, useState } from 'react';
import { getFigureById, saveFigure } from '@/lib/figures/storage';
import type { EditorStyles, FigureAnnotation, FigureDataSnapshot } from '@/lib/figures/types';
import { inferColumnTypes } from '@/lib/parser/column-inference';
import type { ParsedData } from '@/lib/parser/types';
import { completeMappings } from '@/lib/templates/column-matching';
import { TemplateRegistry } from '@/lib/templates/registry';
import { useDataStore } from '@/stores/data-store';
import { useTemplateStore } from '@/stores/template-store';
import { isWide } from './chart-kind';
import { useChartData } from './useChartData';

const DEFAULT_STYLES: EditorStyles = {
  fontSize: 12,
  showGrid: true,
  gridStyle: 'dashed',
  gridColor: '#E5E7EB',
  xAxisTitle: '',
  xAxisFontSize: 12,
  xAxisColor: '#374151',
  xTickFontSize: 11,
  xTickColor: '#4B5563',
  xTickRotation: 0,
  yAxisTitle: '',
  yAxisFontSize: 12,
  yAxisColor: '#374151',
  yTickFontSize: 11,
  yTickColor: '#4B5563',
  pointRadius: 4,
  pointOpacity: 0.8,
  barRadius: 3,
  lineWidth: 2,
  panelLetter: '',
  marginTop: 45,
  marginRight: 30,
  marginBottom: 55,
  marginLeft: 65,
};

const createFigureId = () => `fig_${Math.random().toString(36).substring(2, 9)}_${Date.now().toString(36)}`;

function toParsedData({ headers, rows, fileName, canvasData }: FigureDataSnapshot): ParsedData {
  return {
    headers,
    rows,
    rowCount: rows.length,
    columns: inferColumnTypes(headers, rows),
    fileName,
    parseErrors: [],
    canvasData,
  };
}

/** The state of the figure. It starts with the chart from the template gallery, or with a saved figure. */
function useFigureState(openedId?: string) {
  const { parsedData, setParsedData } = useDataStore();
  const { selectedTemplateId, columnMappings, setColumnMapping, setColumnMappings, figureTitle, setFigureTitle } =
    useTemplateStore();
  const [figureId, setFigureId] = useState(openedId);
  const [isMissing, setIsMissing] = useState(false);
  const [chartType, setChartType] = useState(selectedTemplateId || 'pedigree-tree');
  const [journalPreset, setJournalPreset] = useState(isWide(chartType) ? 'nature_genetics_2col' : 'ajhg');
  const [styles, setStyles] = useState(DEFAULT_STYLES);
  const [annotations, setAnnotations] = useState<FigureAnnotation[]>([]);

  // Follows the chart type that the user picks in the template gallery.
  useEffect(() => {
    if (!selectedTemplateId) return;
    setChartType(selectedTemplateId);
    if (isWide(selectedTemplateId)) setJournalPreset('nature_genetics_2col');
  }, [selectedTemplateId]);

  // Opens a saved figure. The effect depends on the address only: saving a new figure also gives it an id,
  // and loading it again at that moment would undo changes that the user makes in the meantime.
  useEffect(() => {
    if (!openedId) return;
    getFigureById(openedId).then((figure) => {
      if (!figure) {
        setIsMissing(true);
        return;
      }
      setFigureTitle(figure.title);
      setChartType(figure.templateId);
      setJournalPreset(figure.journalPreset);
      setStyles((current) => ({ ...current, ...figure.editorState.styles }));
      setAnnotations(figure.editorState.annotations ?? []);
      setColumnMappings(figure.editorState.columnMappings ?? {});
      setParsedData(toParsedData(figure.dataSnapshot));
    });
  }, [openedId, setColumnMappings, setFigureTitle, setParsedData]);

  return {
    parsedData, columnMappings, setColumnMapping, setColumnMappings, figureTitle, setFigureTitle,
    figureId, setFigureId, isMissing, chartType, setChartType, journalPreset, setJournalPreset,
    styles, setStyles, annotations, setAnnotations,
  };
}

export type FigureEditor = ReturnType<typeof useFigureEditor>;

/**
 * Everything that belongs to the figure itself, and the ways to change it.
 * How the page shows the figure (zoom, open tab) is kept elsewhere.
 */
export function useFigureEditor(openedId?: string) {
  const { parsedData, columnMappings, setColumnMappings, setFigureId, setChartType, setStyles, setAnnotations, ...figure } =
    useFigureState(openedId);
  const { figureId, figureTitle, chartType, journalPreset, styles, annotations } = figure;

  const { records: data, headers, rows, columns } = useChartData(parsedData, chartType);
  const template = TemplateRegistry.getById(chartType);
  const mappings = useMemo(
    () => (template ? completeMappings(template, columns, columnMappings) : columnMappings),
    [template, columns, columnMappings]
  );

  const changeChartType = (templateId: string) => {
    setChartType(templateId);
    // "x" means something else in every chart, so the choices for the old chart do not fit the new one.
    // Annotations, axis titles and limits describe the old chart as well.
    setColumnMappings({});
    setAnnotations([]);
    setStyles((current) => ({
      ...current, xAxisTitle: '', yAxisTitle: '', thresholdX: undefined, thresholdY: undefined, showThresholds: undefined,
    }));
  };

  const save = async (zoom: number) => {
    const now = new Date().toISOString();
    const saved = await saveFigure({
      id: figureId || createFigureId(),
      title: figureTitle || 'Untitled Figure',
      templateId: chartType,
      journalPreset,
      createdAt: now,
      updatedAt: now,
      dataSnapshot: { headers, rows, fileName: parsedData?.fileName, canvasData: parsedData?.canvasData },
      editorState: { columnMappings: mappings, styles, annotations, zoom },
    });
    setFigureId(saved.id);
    if (!window.location.pathname.includes(saved.id)) window.history.pushState(null, '', `/editor/${saved.id}`);
  };

  return {
    ...figure,
    data,
    canvasData: parsedData?.canvasData,
    headers,
    template,
    mappings,
    changeChartType,
    updateStyles: (changes: EditorStyles) => setStyles((current) => ({ ...current, ...changes })),
    addAnnotations: (added: FigureAnnotation[]) => setAnnotations((current) => [...current, ...added]),
    removeAnnotation: (id: string) => setAnnotations((current) => current.filter((item) => item.id !== id)),
    clearAnnotations: () => setAnnotations([]),
    save,
  };
}
