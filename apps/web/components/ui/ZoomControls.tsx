import React from 'react';
import { Maximize, ZoomIn, ZoomOut } from 'lucide-react';
import { IconButton } from './IconButton';

interface ZoomControlsProps {
  /** In percent. */
  zoom: number;
  /** Null means: as large as the space allows. */
  onChange: (zoom: number | null) => void;
  min: number;
  max: number;
  step: number;
}

export function ZoomControls({ zoom, onChange, min, max, step }: ZoomControlsProps) {
  return (
    <div className="flex items-center">
      <IconButton label="Zoom out" onClick={() => onChange(Math.max(min, zoom - step))}><ZoomOut className="w-4 h-4" /></IconButton>
      <span className="w-11 text-center font-mono text-xs text-text-secondary">{zoom}%</span>
      <IconButton label="Zoom in" onClick={() => onChange(Math.min(max, zoom + step))}><ZoomIn className="w-4 h-4" /></IconButton>
      <IconButton label="Fit the figure to the space" onClick={() => onChange(null)}><Maximize className="w-3.5 h-3.5" /></IconButton>
    </div>
  );
}
