'use client';

import React, { useState, useMemo } from 'react';
import { TemplateRegistry } from '../../lib/templates/registry';
import { TemplateCard } from './TemplateCard';
import { Search } from 'lucide-react';
import { ChoiceGroup } from '@/components/ui/ChoiceGroup';
import { FIELD_CLASS } from '@/components/ui/field';
import { useDataStore } from '@/stores/data-store';

const CATEGORIES = ['All', 'Universal', 'Biomedical', 'Genomics', 'Tables', 'Advanced'].map((name) => ({ value: name, label: name }));

export function TemplateGallery() {
  const [activeCategory, setActiveCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const { parsedData } = useDataStore();

  const columns = useMemo(() => {
    return parsedData?.columns || [];
  }, [parsedData]);

  const templates = useMemo(() => {
    let result = TemplateRegistry.getAll();

    if (activeCategory !== 'All') {
      result = result.filter(t => t.category.toLowerCase() === activeCategory.toLowerCase());
    }

    if (searchQuery.trim() !== '') {
      result = TemplateRegistry.search(searchQuery).filter(
        t => activeCategory === 'All' || t.category.toLowerCase() === activeCategory.toLowerCase()
      );
    }

    return result;
  }, [activeCategory, searchQuery]);

  const scoredTemplates = useMemo(() => {
    const scores = columns.length > 0 ? TemplateRegistry.getCompatible(columns) : [];
    const scoreMap = new Map(scores.map(s => [s.template.id, s]));
    
    // Sort templates by score if any
    return [...templates].sort((a, b) => {
       const scoreA = scoreMap.get(a.id)?.score || 0;
       const scoreB = scoreMap.get(b.id)?.score || 0;
       return scoreB - scoreA;
    }).map(t => ({ template: t, compatibility: scoreMap.get(t.id) }));

  }, [templates, columns]);

  return (
    <div className="w-full max-w-6xl mx-auto space-y-4">
      <h2 className="text-h2 font-semibold">All templates</h2>

      {/* Search and Filter */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <ChoiceGroup label="Category" options={CATEGORIES} value={activeCategory} onChange={setActiveCategory} className="grid-cols-3 sm:grid-flow-col sm:grid-cols-none" />
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-secondary" />
          <input 
            type="text" 
            aria-label="Search templates"
            placeholder="Search templates..." 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className={`${FIELD_CLASS} h-9 pl-9 pr-3 lg:w-64`}
          />
        </div>
      </div>

      {/* Grid */}
      {scoredTemplates.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {scoredTemplates.map(({ template, compatibility }) => (
            <TemplateCard key={template.id} template={template} compatibility={compatibility} />
          ))}
        </div>
      ) : (
        <div className="text-center py-20 bg-surface-elevated border border-border rounded-lg">
          <p className="text-text-secondary font-medium">No templates found matching your criteria.</p>
          <button 
            onClick={() => { setActiveCategory('All'); setSearchQuery(''); }}
            className="mt-4 text-accent hover:underline font-medium text-sm"
          >
            Clear filters
          </button>
        </div>
      )}
    </div>
  );
}
