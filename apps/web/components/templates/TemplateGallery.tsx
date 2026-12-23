'use client';

import React, { useState, useMemo } from 'react';
import { TemplateRegistry } from '../../lib/templates/registry';
import { TemplateCard } from './TemplateCard';
import { Search } from 'lucide-react';

import { useDataStore } from '@/stores/data-store';

const CATEGORIES = ['All', 'Universal', 'Biomedical', 'Genomics', 'Tables', 'Advanced'];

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
    <div className="w-full max-w-6xl mx-auto space-y-8">
      {/* Search and Filter */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map(category => (
            <button
              key={category}
              aria-pressed={activeCategory === category}
              onClick={() => setActiveCategory(category)}
              className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
                activeCategory === category 
                  ? 'bg-[#0D7377] text-white shadow-sm' 
                  : 'bg-white border border-neutral-200 text-neutral-600 hover:bg-neutral-50'
              }`}
            >
              {category}
            </button>
          ))}
        </div>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
          <input 
            type="text" 
            aria-label="Search templates"
            placeholder="Search templates..." 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full md:w-64 pl-10 pr-4 py-2 bg-white border border-neutral-200 rounded-lg text-sm focus:ring-2 focus:ring-[#0D7377]/20 focus:border-[#0D7377]"
          />
        </div>
      </div>

      {/* Grid */}
      {scoredTemplates.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {scoredTemplates.map(({ template, compatibility }) => (
            <TemplateCard key={template.id} template={template} compatibility={compatibility} />
          ))}
        </div>
      ) : (
        <div className="text-center py-20 bg-white border border-neutral-200 rounded-xl">
          <p className="text-neutral-500 font-medium">No templates found matching your criteria.</p>
          <button 
            onClick={() => { setActiveCategory('All'); setSearchQuery(''); }}
            className="mt-4 text-[#0D7377] hover:underline font-medium text-sm"
          >
            Clear filters
          </button>
        </div>
      )}
    </div>
  );
}
