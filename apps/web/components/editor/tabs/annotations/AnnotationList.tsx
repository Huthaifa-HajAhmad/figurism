import React from 'react';
import { Trash2 } from 'lucide-react';
import { describeAnnotation } from '../../annotation-factory';
import type { FigureEditor } from '../../useFigureEditor';

type AnnotationListProps = Pick<FigureEditor, 'annotations' | 'removeAnnotation' | 'clearAnnotations'>;

export function AnnotationList({ annotations, removeAnnotation, clearAnnotations }: AnnotationListProps) {
  return (
    <section className="space-y-2 bg-gray-50/70 p-3.5 rounded-xl border border-gray-100">
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold text-gray-800 uppercase tracking-wide">
          Active Annotations ({annotations.length})
        </span>
        <button onClick={clearAnnotations} className="text-[10px] text-red-500 hover:underline cursor-pointer">
          Clear All
        </button>
      </div>
      <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
        {annotations.map((annotation) => (
          <div
            key={annotation.id}
            className="flex items-center justify-between bg-white border border-gray-200/80 px-2.5 py-1.5 rounded-lg text-xs shadow-2xs"
          >
            <div className="flex items-center gap-1.5 truncate">
              <span className="text-[9px] font-bold uppercase tracking-wider text-[#0D7377] bg-[#0D7377]/10 px-1.5 py-0.5 rounded">
                {annotation.type}
              </span>
              <span className="font-mono text-gray-700 text-[11px] truncate">{describeAnnotation(annotation)}</span>
            </div>
            <button
              onClick={() => removeAnnotation(annotation.id)}
              className="p-1 text-gray-400 hover:text-red-600 rounded hover:bg-red-50 transition-colors ml-1 flex-shrink-0 cursor-pointer"
              title="Delete annotation"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>
    </section>
  );
}
