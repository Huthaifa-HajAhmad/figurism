"use client";

import React, { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import { getSavedFigures, deleteFigure, duplicateFigure } from "@/lib/figures/storage";
import { removeDraft, type Draft } from "@/lib/figures/drafts";
import { SavedFigure } from "@/lib/figures/types";
import { DraftList } from "@/components/dashboard/DraftList";
import { ChartRenderer } from "@/components/charts/ChartRenderer";
import { 
  Plus, 
  Search, 
  Trash2, 
  Copy, 
  ExternalLink, 
  Layers, 
  Sparkles, 
  Clock, 
  Loader2,
  LayoutGrid
} from "lucide-react";

export default function DashboardPage() {
  const [figures, setFigures] = useState<SavedFigure[]>([]);
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [isListComplete, setIsListComplete] = useState(true);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedType, setSelectedType] = useState<string>("all");

  const loadFigures = async () => {
    setIsLoading(true);
    const { figures: savedFigures, isComplete, drafts: unsaved } = await getSavedFigures();
    setFigures(savedFigures);
    setDrafts(unsaved);
    setIsListComplete(isComplete);
    setIsLoading(false);
  };

  useEffect(() => {
    loadFigures();
  }, []);

  const handleDelete = async (id: string, title: string) => {
    if (confirm(`Are you sure you want to delete "${title}"?`)) {
      try {
        await deleteFigure(id);
        setFigures(prev => prev.filter(f => f.id !== id));
        setDrafts(prev => prev.filter(draft => draft.id !== id));
      } catch (err) {
        alert((err as Error).message);
      }
    }
  };

  const handleDiscard = ({ id, title }: Draft) => {
    if (!confirm(`Discard the unsaved changes of "${title}"? This cannot be undone.`)) return;
    removeDraft(id);
    setDrafts(prev => prev.filter(draft => draft.id !== id));
  };

  const handleDuplicate = async (id: string) => {
    try {
      const copy = await duplicateFigure(id);
      if (copy) setFigures(prev => [copy, ...prev]);
    } catch (err) {
      alert((err as Error).message);
    }
  };

  const filteredFigures = useMemo(() => {
    return figures.filter(fig => {
      const matchesSearch = fig.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        fig.templateId.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesType = selectedType === "all" || fig.templateId === selectedType;
      return matchesSearch && matchesType;
    });
  }, [figures, searchQuery, selectedType]);

  const uniqueTemplates = useMemo(() => {
    const set = new Set(figures.map(f => f.templateId));
    return Array.from(set);
  }, [figures]);

  return (
    <div className="max-w-7xl mx-auto p-8 flex flex-col gap-8">
      {/* Header Banner */}
      <header className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-gray-200/80 pb-6">
        <div>
          <h1 className="font-serif text-3xl font-bold text-[#0D7377] tracking-tight">
            Scientific Figures Workspace
          </h1>
          <p className="text-gray-600 text-sm mt-1">
            Manage, customize, and export publication-grade figures across clinical cohorts and genomic studies.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/templates"
            className="px-4 py-2 text-xs font-semibold text-gray-700 bg-white border border-gray-200 hover:border-[#0D7377] hover:text-[#0D7377] rounded-lg shadow-xs transition-colors flex items-center gap-1.5"
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Browse Templates</span>
          </Link>
          <Link
            href="/composer"
            className="px-3.5 py-2 text-xs font-semibold text-gray-700 bg-white hover:bg-gray-50 border border-gray-200 hover:border-[#0D7377] rounded-lg shadow-2xs transition-colors flex items-center gap-1.5"
          >
            <LayoutGrid className="w-3.5 h-3.5 text-[#0D7377]" />
            <span>Multi-Panel Composer</span>
          </Link>
          <Link
            href="/upload"
            className="px-4 py-2 text-xs font-semibold text-white bg-[#0D7377] hover:bg-[#0b5a5d] rounded-lg shadow-xs transition-colors flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>+ New Figure</span>
          </Link>
        </div>
      </header>

      {/* Search & Filter Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white p-3.5 rounded-xl border border-gray-200/80 shadow-xs">
        <div className="relative flex-1 w-full sm:w-auto">
          <Search className="w-4 h-4 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            aria-label="Search saved figures"
            placeholder="Search saved figures by title or type..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-1.5 text-xs bg-gray-50/70 border border-gray-200 rounded-lg focus:border-[#0D7377] focus:bg-white transition-all"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
          <select
            aria-label="Chart type"
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value)}
            className="px-3 py-1.5 text-xs bg-gray-50/70 border border-gray-200 rounded-lg text-gray-700 focus:border-[#0D7377] cursor-pointer"
          >
            <option value="all">All Chart Types ({figures.length})</option>
            {uniqueTemplates.map(t => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </div>
      </div>

      <DraftList drafts={drafts} onDelete={handleDiscard} />

      {!isListComplete && (
        <p role="status" className="p-3 text-sm bg-yellow-50 border border-yellow-300 text-yellow-900 rounded-lg">
          The figures on the server could not be loaded. This list shows only the figures saved in this browser.
        </p>
      )}

      {/* Loading State */}
      {isLoading ? (
        <div className="flex flex-col items-center justify-center p-16 text-gray-500 gap-3">
          <Loader2 className="w-8 h-8 animate-spin text-[#0D7377]" />
          <span className="text-sm font-medium">Loading your scientific workspace...</span>
        </div>
      ) : filteredFigures.length === 0 ? (
        /* Empty State */
        <div className="bg-white rounded-2xl border border-dashed border-gray-300 p-12 text-center flex flex-col items-center max-w-lg mx-auto shadow-xs">
          <div className="w-14 h-14 rounded-full bg-[#0D7377]/10 flex items-center justify-center text-[#0D7377] mb-4">
            <Sparkles className="w-7 h-7" />
          </div>
          <h2 className="font-serif text-lg font-bold text-gray-900 mb-1">
            {searchQuery ? "No figures match your search" : "No saved figures yet"}
          </h2>
          <p className="text-xs text-gray-600 max-w-sm mb-6">
            {searchQuery 
              ? "Try adjusting your search query or clear the filter to view all projects."
              : "Upload a dataset (Excel, CSV or TSV) or explore our genomic templates to create and save your first publication figure."}
          </p>
          <div className="flex gap-3">
            <Link
              href="/upload"
              className="px-4 py-2 text-xs font-semibold text-white bg-[#0D7377] hover:bg-[#0b5a5d] rounded-lg shadow-sm transition-colors"
            >
              Upload Dataset & Create Figure
            </Link>
            <Link
              href="/editor"
              className="px-4 py-2 text-xs font-semibold text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
            >
              Open Scratchpad Studio
            </Link>
          </div>
        </div>
      ) : (
        /* Figures Grid */
        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredFigures.map((fig) => {
            const chartData = fig.dataSnapshot?.headers && fig.dataSnapshot?.rows
              ? fig.dataSnapshot.rows.slice(0, 30).map(row => {
                  const obj: Record<string, unknown> = {};
                  fig.dataSnapshot.headers.forEach((h, idx) => {
                    obj[h] = row[idx];
                  });
                  return obj;
                })
              : [];

            return (
              <div 
                key={fig.id} 
                className="group bg-white rounded-xl border border-gray-200/90 hover:border-[#0D7377]/50 shadow-xs hover:shadow-md transition-all flex flex-col overflow-hidden"
              >
                {/* Visual Chart Thumbnail Viewport */}
                <Link 
                  href={`/editor/${fig.id}`}
                  className="aspect-video bg-[#F4F4F1] border-b border-gray-100 flex items-center justify-center p-3 relative overflow-hidden group-hover:bg-[#f0f0eb] transition-colors"
                  style={{
                    backgroundImage: 'radial-gradient(#d1d5db 1px, transparent 1px)',
                    backgroundSize: '16px 16px'
                  }}
                >
                  <div className="transform scale-[0.45] pointer-events-none origin-center">
                    {chartData.length > 0 ? (
                      <ChartRenderer
                        templateId={fig.templateId}
                        data={chartData}
                        config={{
                          title: fig.title,
                          mappings: fig.editorState?.columnMappings || {},
                          canvasData: fig.dataSnapshot?.canvasData
                        }}
                        styles={fig.editorState?.styles || { fontSize: 12 }}
                        journalPreset={fig.journalPreset}
                        width={460}
                        height={260}
                      />
                    ) : (
                      <div className="text-gray-500 font-mono text-sm">Figure Canvas</div>
                    )}
                  </div>

                  <div className="absolute top-2.5 right-2.5 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity bg-white/90 backdrop-blur-xs px-2 py-1 rounded text-[11px] font-medium text-[#0D7377] flex items-center gap-1 shadow-xs">
                    <span>Open Studio</span>
                    <ExternalLink className="w-3 h-3" />
                  </div>
                </Link>

                {/* Card Content & Metadata */}
                <div className="p-4 flex flex-col flex-1 justify-between gap-3">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-[#0D7377] bg-[#0D7377]/10 px-2 py-0.5 rounded">
                        {fig.templateId.replace("-", " ")}
                      </span>
                      <span className="text-[10px] font-mono text-gray-600 bg-gray-100 px-1.5 py-0.5 rounded">
                        {fig.journalPreset.toUpperCase()}
                      </span>
                    </div>

                    <Link href={`/editor/${fig.id}`}>
                      <h2 className="font-serif text-base font-bold text-gray-900 hover:text-[#0D7377] transition-colors line-clamp-1">
                        {fig.title || "Untitled Figure"}
                      </h2>
                    </Link>
                  </div>

                  {/* Card Footer: Metadata & Actions */}
                  <div className="pt-3 border-t border-gray-100 flex items-center justify-between text-xs text-gray-600">
                    <div className="flex items-center gap-1 text-[11px]">
                      <Clock className="w-3 h-3 text-gray-500" />
                      <span>{new Date(fig.updatedAt).toLocaleDateString()}</span>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => handleDuplicate(fig.id)}
                        className="p-1.5 hover:text-[#0D7377] hover:bg-[#0D7377]/10 rounded transition-colors"
                        title="Duplicate figure"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDelete(fig.id, fig.title)}
                        className="p-1.5 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
                        title="Delete figure"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </section>
      )}
    </div>
  );
}
