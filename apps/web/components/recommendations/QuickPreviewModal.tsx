'use client';

import React, { useMemo } from 'react';
import { ChartRenderer } from '@/components/charts/ChartRenderer';
import { useDataStore } from '@/stores/data-store';
import { useTemplateStore } from '@/stores/template-store';
import Link from 'next/link';

interface QuickPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  templateName: string;
  templateId: string;
}

const DEFAULT_FULL_DATA = [
  { x: -3.2, y: 0.00001, label: "PTEN", log2fc: -3.2, log2FoldChange: -3.2, pvalue: 0.00001, padj: 0.00001, category: "BRCA1", value: 12 },
  { x: 4.5, y: 0.000001, label: "EGFR", log2fc: 4.5, log2FoldChange: 4.5, pvalue: 0.000001, padj: 0.000001, category: "TP53", value: 28 },
  { x: 2.1, y: 0.002, label: "MYC", log2fc: 2.1, log2FoldChange: 2.1, pvalue: 0.002, padj: 0.002, category: "EGFR", value: 18 },
  { x: -1.8, y: 0.005, label: "CDKN2A", log2fc: -1.8, log2FoldChange: -1.8, pvalue: 0.005, padj: 0.005, category: "MYC", value: 15 },
  { x: 0.2, y: 0.35, label: "ACTB", log2fc: 0.2, log2FoldChange: 0.2, pvalue: 0.35, padj: 0.35, category: "ACTB", value: 9 },
  { x: -0.1, y: 0.75, label: "GAPDH", log2fc: -0.1, log2FoldChange: -0.1, pvalue: 0.75, padj: 0.75, category: "GAPDH", value: 11 },
];

export function QuickPreviewModal({ isOpen, onClose, templateName, templateId }: QuickPreviewModalProps) {
  const { parsedData } = useDataStore();
  const { selectTemplate } = useTemplateStore();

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
    return DEFAULT_FULL_DATA;
  }, [parsedData]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="bg-[#FAFAF8] rounded-2xl shadow-2xl border border-border w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        <div className="px-6 py-4 border-b border-border bg-white flex justify-between items-center">
          <div>
            <h2 className="font-display text-2xl text-accent">{templateName}</h2>
            <p className="text-xs text-text-secondary">Full-size live publication preview</p>
          </div>
          <button 
            onClick={onClose}
            className="text-text-secondary hover:text-text-primary p-2 rounded-lg hover:bg-surface transition-colors"
          >
            ✕
          </button>
        </div>
        
        <div className="p-8 flex-grow overflow-auto flex items-center justify-center bg-[#FAFAF8] min-h-[450px]">
          <div className="bg-white p-4 rounded-xl shadow-md border border-border">
            <ChartRenderer 
              templateId={templateId} 
              data={data} 
              config={{ title: templateName, showGrid: true }} 
              width={650} 
              height={420} 
            />
          </div>
        </div>
        
        <div className="px-6 py-4 border-t border-border bg-white flex justify-between items-center">
          <span className="text-xs text-text-secondary font-mono">
            {data.length} records mapped
          </span>
          <div className="flex gap-3">
            <button 
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium border border-border text-text-secondary hover:text-text-primary rounded-lg hover:bg-surface transition-colors"
            >
              Close
            </button>
            <Link
              href="/editor"
              onClick={() => {
                selectTemplate({ id: templateId, name: templateName } as any);
                onClose();
              }}
              className="px-5 py-2 text-sm font-medium bg-accent text-text-inverse rounded-lg hover:bg-accent-hover transition-colors shadow-sm"
            >
              Open in Studio
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
