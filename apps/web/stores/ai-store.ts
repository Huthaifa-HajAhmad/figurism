import { create } from 'zustand';
import type { TemplateRecommendation, FullAnalysisResult } from '../lib/ai/types';
import type { ColumnProfile } from '../lib/parser/types';

interface AiStore {
  quickRecommendations: TemplateRecommendation[];
  fullAnalysis: FullAnalysisResult | null;
  isAnalyzing: boolean;
  quickLoading: boolean;
  error: string | null;
  activeQuickPreviewTemplate: TemplateRecommendation | null;

  setQuickRecommendations: (recs: TemplateRecommendation[]) => void;
  setFullAnalysis: (analysis: FullAnalysisResult | null) => void;
  setActiveQuickPreview: (rec: TemplateRecommendation | null) => void;
  fetchQuickRecommendations: (columns: ColumnProfile[], rowCount: number, fileName?: string) => Promise<void>;
  fetchFullAnalysis: (headers: string[], rows: unknown[][], columns: ColumnProfile[], isPiiStripped: boolean) => Promise<void>;
}

export const useAiStore = create<AiStore>((set) => ({
  quickRecommendations: [],
  fullAnalysis: null,
  isAnalyzing: false,
  quickLoading: false,
  error: null,
  activeQuickPreviewTemplate: null,

  setQuickRecommendations: (recs) => set({ quickRecommendations: recs }),
  setFullAnalysis: (analysis) => set({ fullAnalysis: analysis }),
  setActiveQuickPreview: (rec) => set({ activeQuickPreviewTemplate: rec }),

  fetchQuickRecommendations: async (columns, rowCount, fileName) => {
    set({ quickLoading: true, error: null });
    try {
      const response = await fetch('/api/ai/recommend', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ columns, rowCount, fileName }),
      });
      if (!response.ok) {
        throw new Error('Failed to fetch recommendations');
      }
      const data = await response.json();
      set({ quickRecommendations: data.recommendations, quickLoading: false });
    } catch (error) {
      set({ error: (error as Error).message, quickLoading: false });
    }
  },

  fetchFullAnalysis: async (headers, rows, columns, isPiiStripped) => {
    set({ isAnalyzing: true, error: null });
    try {
      const response = await fetch('/api/ai/full-analysis', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ headers, rows, columns, isPiiStripped }),
      });
      if (!response.ok) {
        throw new Error('Failed to fetch full analysis');
      }
      const data = await response.json();
      set({ fullAnalysis: data, isAnalyzing: false });
    } catch (error) {
      set({ error: (error as Error).message, isAnalyzing: false });
    }
  }
}));
