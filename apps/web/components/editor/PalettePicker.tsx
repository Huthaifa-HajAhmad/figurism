'use client';

import React from 'react';
import { GROUP_PALETTES, type ColorPalette } from '@/lib/color/palettes';

interface PalettePickerProps {
  /** The palettes to choose from. Without them, the ones for groups are offered. */
  palettes?: ColorPalette[];
  selectedId?: string;
  onSelect: (paletteId: string, colors: string[]) => void;
}

export function PalettePicker({ palettes = GROUP_PALETTES, selectedId = 'scholarly', onSelect }: PalettePickerProps) {
  const normSelected = selectedId.replace(/-/g, '_');

  return (
    <div>
      <div className="flex flex-col gap-1 max-h-56 overflow-y-auto p-0.5">
        {palettes.map((palette) => {
          const isSelected = palette.id === selectedId || palette.id === normSelected;
          return (
            <button
              key={palette.id}
              type="button"
              aria-pressed={isSelected}
              onClick={() => onSelect(palette.id, palette.colors)}
              className={`flex items-center justify-between px-2 py-1.5 rounded-md border text-left transition-colors ${
                isSelected
                  ? 'border-accent bg-accent-light'
                  : 'border-transparent hover:bg-surface'
              }`}
            >
              <div className="min-w-0 pr-2">
                <span className="text-xs text-text-primary font-semibold block truncate">
                  {palette.name}
                </span>
                {palette.description && (
                  <span className="text-caption text-text-secondary block truncate">
                    {palette.description}
                  </span>
                )}
              </div>
              <div className="flex gap-0.5 flex-shrink-0">
                {palette.colors.slice(0, 5).map((color, i) => (
                  <div 
                    key={i} 
                    className="w-3.5 h-3.5 rounded-xs"
                    style={{ backgroundColor: color }}
                  />
                ))}
                {palette.colors.length > 5 && (
                  <span className="text-caption text-text-secondary self-center pl-0.5">
                    +{palette.colors.length - 5}
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

