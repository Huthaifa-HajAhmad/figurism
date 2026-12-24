"use client";

import React, { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import { getSavedFigures, deleteFigure, duplicateFigure } from "@/lib/figures/storage";
import { SavedFigure } from "@/lib/figures/types";
import { TemplateRegistry } from "@/lib/templates/registry";
import { FigureCard } from "@/components/dashboard/FigureCard";
import { buttonClass } from "@/components/ui/Button";
import { CustomSelect } from "@/components/ui/CustomSelect";
import { FIELD_CLASS } from "@/components/ui/field";
import { Notice } from "@/components/ui/Notice";
import { Layers, LayoutPanelTop, Loader2, Plus, Search } from "lucide-react";

export default function DashboardPage() {
  const [figures, setFigures] = useState<SavedFigure[]>([]);
  const [isListComplete, setIsListComplete] = useState(true);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedType, setSelectedType] = useState<string>("all");

  const loadFigures = async () => {
    setIsLoading(true);
    const { figures: savedFigures, isComplete } = await getSavedFigures();
    setFigures(savedFigures);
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
      } catch (err) {
        alert((err as Error).message);
      }
    }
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
    <div className="max-w-7xl mx-auto p-8 flex flex-col gap-6">
      <header className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-h1 font-semibold mb-1">Scientific Figures Workspace</h1>
          <p className="text-text-secondary">
            Manage, customize, and export publication-grade figures across clinical cohorts and genomic studies.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link href="/templates" className={buttonClass("secondary", "md")}>
            <Layers className="w-4 h-4" />
            Browse Templates
          </Link>
          <Link href="/composer" className={buttonClass("secondary", "md")}>
            <LayoutPanelTop className="w-4 h-4" />
            Multi-Panel Composer
          </Link>
          <Link href="/upload" className={buttonClass("primary", "md")}>
            <Plus className="w-4 h-4" />
            New Figure
          </Link>
        </div>
      </header>

      <div className="flex items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-text-secondary absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            aria-label="Search saved figures"
            placeholder="Search saved figures by title or type..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className={`${FIELD_CLASS} h-9 pl-9 pr-3`}
          />
        </div>
        <div className="w-56">
          <CustomSelect
            label="Chart type"
            value={selectedType}
            onChange={setSelectedType}
            options={[
              { value: "all", label: `All Chart Types (${figures.length})` },
              ...uniqueTemplates.map((id) => ({ value: id, label: TemplateRegistry.getById(id)?.name ?? id })),
            ]}
          />
        </div>
      </div>

      {!isListComplete && (
        <Notice tone="warning" role="status">
          The figures on the server could not be loaded. This list shows only the figures saved in this browser.
        </Notice>
      )}

      {isLoading ? (
        <div className="flex items-center justify-center p-16 text-text-secondary gap-3">
          <Loader2 className="w-5 h-5 animate-spin text-accent" />
          <span className="text-sm font-medium">Loading your scientific workspace...</span>
        </div>
      ) : filteredFigures.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border-strong p-12 text-center flex flex-col items-center w-full max-w-lg mx-auto">
          <h2 className="text-h2 font-semibold mb-1">
            {searchQuery ? "No figures match your search" : "No saved figures yet"}
          </h2>
          <p className="text-sm text-text-secondary max-w-sm mb-6">
            {searchQuery 
              ? "Try adjusting your search query or clear the filter to view all projects."
              : "Upload a dataset (Excel, CSV or TSV) or explore our genomic templates to create and save your first publication figure."}
          </p>
          <div className="flex gap-3">
            <Link href="/upload" className={buttonClass("primary", "md")}>Upload Dataset & Create Figure</Link>
            <Link href="/editor" className={buttonClass("secondary", "md")}>Open Scratchpad Studio</Link>
          </div>
        </div>
      ) : (
        <section aria-label="Saved figures" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredFigures.map((figure) => (
            <FigureCard
              key={figure.id}
              figure={figure}
              onDuplicate={() => handleDuplicate(figure.id)}
              onDelete={() => handleDelete(figure.id, figure.title)}
            />
          ))}
        </section>
      )}
    </div>
  );
}
