'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useAiStore } from '@/stores/ai-store';
import { useDataStore } from '@/stores/data-store';
import { useTemplateStore } from '@/stores/template-store';

export function FullAiAnalysisPanel() {
  const [isOpen, setIsOpen] = useState(false);
  const { parsedData, isPiiStripped } = useDataStore();
  const { fullAnalysis, isAnalyzing, fetchFullAnalysis } = useAiStore();
  const { selectTemplate } = useTemplateStore();

  const handleAnalyze = async () => {
    if (!parsedData) return;
    await fetchFullAnalysis(
      parsedData.headers,
      parsedData.rows,
      parsedData.columns,
      isPiiStripped
    );
  };

  return (
    <div className="border border-border bg-surface rounded-2xl overflow-hidden shadow-sm my-8 transition-all">
      <div 
        className="px-6 py-4 bg-surface-elevated flex justify-between items-center cursor-pointer hover:bg-surface/50 transition-colors"
        onClick={() => setIsOpen(!isOpen)}
      >
        <div className="flex items-center gap-3">
          <span className="p-2 bg-accent-light text-accent rounded-lg text-lg">🧬</span>
          <div>
            <h3 className="font-display text-xl text-text-primary">Full AI Analysis Mode</h3>
            <p className="text-xs text-text-secondary">Deep pattern discovery, biological interpretation & publication figure strategy</p>
          </div>
        </div>
        <span className="text-text-secondary text-sm font-mono">{isOpen ? '▲ Collapse' : '▼ Expand'}</span>
      </div>

      {isOpen && (
        <div className="p-6 border-t border-border bg-canvas">
          {!fullAnalysis && !isAnalyzing ? (
            <div className="text-center py-10 max-w-xl mx-auto">
              <div className="w-12 h-12 bg-accent-light text-accent rounded-full flex items-center justify-center mx-auto mb-4 text-2xl">
                🔬
              </div>
              <h4 className="font-display text-xl text-text-primary mb-2">Ready to analyze your dataset</h4>
              <p className="text-sm text-text-secondary mb-6 font-sans">
                Our AI engine will scan all dimensions of your data to detect hidden clusters, biological anomalies, statistical power, and outline a complete 4-figure manuscript suite.
                <br />
                <span className="text-xs text-success font-medium">✓ Zero PII leaves your browser unprotected</span>
              </p>
              <button 
                onClick={handleAnalyze}
                disabled={!parsedData}
                className="px-6 py-2.5 bg-accent text-text-inverse rounded-lg font-medium hover:bg-accent-hover transition-colors shadow-sm disabled:opacity-50"
              >
                {!parsedData ? "Upload data first" : "Run Full AI Analysis"}
              </button>
            </div>
          ) : isAnalyzing ? (
            <div className="text-center py-12">
              <div className="animate-spin w-8 h-8 border-3 border-accent border-t-transparent rounded-full mx-auto mb-4" />
              <p className="text-accent font-medium font-display text-lg">Deconstructing statistical profiles & biological patterns...</p>
              <p className="text-xs text-text-secondary mt-1">Analyzing {parsedData?.rows.length || 0} rows across {parsedData?.columns.length || 0} features</p>
            </div>
          ) : (
            <div className="space-y-6 font-sans">
              <div className="flex items-center justify-between pb-4 border-b border-border">
                <span className="text-xs font-mono bg-accent-light text-accent px-2.5 py-1 rounded-full font-medium">
                  {fullAnalysis?.engine === 'heuristic_fallback' ? 'Heuristic Synthesis Engine' : 'LLM Domain Analysis Engine'}
                </span>
                <span className="text-xs text-text-secondary font-mono">
                  {fullAnalysis?.analyzedRows} rows evaluated in {fullAnalysis?.executionTimeMs}ms
                </span>
              </div>

              {/* Patterns & Outliers */}
              <section className="bg-surface-elevated p-5 rounded-xl border border-border">
                <h4 className="font-display text-lg text-text-primary mb-3 flex items-center gap-2">
                  <span>🔍</span> Discovered Patterns & Significant Outliers
                </h4>
                <ul className="space-y-2 text-sm text-text-secondary">
                  {fullAnalysis?.patternsAndAnomalies.map((pattern, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="text-accent font-bold">•</span>
                      <span>{pattern}</span>
                    </li>
                  ))}
                </ul>
              </section>

              {/* Statistical Observations */}
              <section className="bg-surface-elevated p-5 rounded-xl border border-border">
                <h4 className="font-display text-lg text-text-primary mb-3 flex items-center gap-2">
                  <span>📊</span> Statistical Observations
                </h4>
                <div className="space-y-2 text-sm text-text-secondary">
                  {fullAnalysis?.statisticalObservations.map((obs, idx) => (
                    <p key={idx} className="p-3 bg-surface rounded-lg border border-border/50">{obs}</p>
                  ))}
                </div>
              </section>

              {/* Biological Interpretation */}
              <section className="bg-surface-elevated p-5 rounded-xl border border-border">
                <h4 className="font-display text-lg text-text-primary mb-2 flex items-center gap-2">
                  <span>💡</span> Biological & Clinical Interpretation
                </h4>
                <p className="text-sm text-text-secondary leading-relaxed">
                  {fullAnalysis?.biologicalInterpretation}
                </p>
              </section>

              {/* Manuscript Figure Suite */}
              <section className="bg-surface-elevated p-5 rounded-xl border border-border">
                <h4 className="font-display text-lg text-text-primary mb-3 flex items-center gap-2">
                  <span>📑</span> Recommended Manuscript Figure Suite
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {fullAnalysis?.manuscriptFigureSuite.map((fig, idx) => (
                    <div key={idx} className="p-4 border border-border rounded-xl bg-canvas flex flex-col justify-between gap-3">
                      <div>
                        <div className="flex justify-between items-start">
                          <span className="text-xs font-mono font-bold text-accent">{fig.figureNumber}</span>
                          <span className="text-xs text-text-secondary bg-surface px-2 py-0.5 rounded">{fig.templateId}</span>
                        </div>
                        <h5 className="font-display text-base text-text-primary mt-1">{fig.title}</h5>
                        <p className="text-xs text-text-secondary mt-1">{fig.purpose}</p>
                      </div>
                      <Link 
                        href="/editor" 
                        onClick={() => selectTemplate({ id: fig.templateId, name: fig.title } as any)}
                        className="text-xs bg-accent text-text-inverse px-3 py-2 rounded-md hover:bg-accent-hover text-center font-medium transition-colors"
                      >
                        Create in Studio
                      </Link>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
