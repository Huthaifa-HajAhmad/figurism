import React from 'react';
import { RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';

interface ZoomControlsProps {
  zoom: number;
  onChange: React.Dispatch<React.SetStateAction<number>>;
}

export function ZoomControls({ zoom, onChange }: ZoomControlsProps) {
  return (
    <div className="flex items-center border border-gray-200 rounded-lg bg-gray-50 px-1 py-0.5 text-xs text-gray-600 shadow-xs">
      <button
        onClick={() => onChange((current) => Math.max(50, current - 10))}
        className="p-1 hover:text-gray-900 hover:bg-white rounded transition-colors"
        title="Zoom out"
      >
        <ZoomOut className="w-3.5 h-3.5" />
      </button>
      <span className="px-2 font-mono font-medium text-gray-700 min-w-[38px] text-center">{zoom}%</span>
      <button
        onClick={() => onChange((current) => Math.min(200, current + 10))}
        className="p-1 hover:text-gray-900 hover:bg-white rounded transition-colors"
        title="Zoom in"
      >
        <ZoomIn className="w-3.5 h-3.5" />
      </button>
      <button
        onClick={() => onChange(100)}
        className="p-1 hover:text-gray-900 hover:bg-white rounded transition-colors ml-0.5 text-gray-400 hover:text-gray-700"
        title="Reset zoom to 100%"
      >
        <RotateCcw className="w-3 h-3" />
      </button>
    </div>
  );
}
