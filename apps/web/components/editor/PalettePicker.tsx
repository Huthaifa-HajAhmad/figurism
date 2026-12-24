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
    <div className="flex flex-col gap-2.5 font-sans">
      <div className="flex flex-col gap-1.5 max-h-56 overflow-y-auto pr-1">
        {palettes.map((palette) => {
          const isSelected = palette.id === selectedId || palette.id === normSelected;
          return (
            <button
              key={palette.id}
              type="button"
              aria-pressed={isSelected}
              onClick={() => onSelect(palette.id, palette.colors)}
              className={`flex items-center justify-between p-2 rounded-lg border text-left transition-all ${
                isSelected
                  ? 'border-[#0D7377] bg-[#0D7377]/5 ring-1 ring-[#0D7377]' 
                  : 'border-gray-200 hover:border-gray-300 bg-white'
              }`}
            >
              <div className="min-w-0 pr-2">
                <span className="text-xs text-gray-800 font-semibold block truncate">
                  {palette.name}
                </span>
                {palette.description && (
                  <span className="text-[10px] text-gray-500 block truncate">
                    {palette.description}
                  </span>
                )}
              </div>
              <div className="flex gap-0.5 flex-shrink-0">
                {palette.colors.slice(0, 5).map((color, i) => (
                  <div 
                    key={i} 
                    className="w-3.5 h-3.5 rounded-xs border border-black/10 shadow-2xs" 
                    style={{ backgroundColor: color }}
                  />
                ))}
                {palette.colors.length > 5 && (
                  <span className="text-[10px] text-gray-500 self-center pl-0.5 font-mono">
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

