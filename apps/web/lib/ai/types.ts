import type { ColumnProfile } from '../parser/types';

export interface TemplateRecommendation {
  templateId: string;
  templateName: string;
  category: string;
  badge: '1st' | '2nd' | '3rd' | 'recommended';
  confidenceScore: number; // 0 - 100
  rationale: string; // 2-3 sentences explaining why this fits the scientific data
  suggestedMappings: Record<string, string>; // e.g. { x: 'log2FoldChange', y: 'padj' }
}

export interface QuickRecommendationResult {
  recommendations: TemplateRecommendation[];
  dataSummary: string;
  executionTimeMs: number;
  engine: 'openai' | 'claude' | 'heuristic_fallback';
}

export interface FigureStrategyItem {
  figureNumber: string; // e.g. 'Figure 1', 'Figure 2', 'Table 1'
  title: string;
  templateId: string;
  purpose: string; // e.g. 'Establish baseline patient cohort demographics and variant classification'
  mappings: Record<string, string>;
}

export interface FullAnalysisResult {
  datasetSummary: string;
  patternsAndAnomalies: string[]; // 3-4 bullet points of discovered trends/outliers
  statisticalObservations: string[]; // e.g. 'Correlation between effect size and significance...'
  biologicalInterpretation: string; // paragraph providing domain interpretation context
  manuscriptFigureSuite: FigureStrategyItem[]; // 3-4 cohesive figures for a research paper
  engine: 'openai' | 'claude' | 'heuristic_fallback';
  analyzedRows: number;
  executionTimeMs: number;
}
