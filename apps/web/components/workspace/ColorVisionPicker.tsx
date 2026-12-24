import React from 'react';
import { Eye } from 'lucide-react';
import { COLOR_VISIONS, VISION_MATRICES, type ColorVision } from '@/lib/color/color-vision';

export const VISION_FILTER = 'color-vision';

/** The filter that changes the colours on the screen. An exported figure never has it. */
export function ColorVisionFilter({ vision }: { vision: ColorVision }) {
  const values = [...VISION_MATRICES[vision].map((row) => [...row, 0, 0]), [0, 0, 0, 1, 0]].flat().join(' ');
  return (
    <svg aria-hidden="true" className="absolute h-0 w-0">
      <filter id={VISION_FILTER} colorInterpolationFilters="linearRGB"><feColorMatrix type="matrix" values={values} /></filter>
    </svg>
  );
}

interface ColorVisionPickerProps {
  vision: ColorVision | null;
  onChange: (vision: ColorVision | null) => void;
}

/** Shows the figure as people with colour blindness see it. The list lies invisibly over the icon while nothing is chosen. */
export function ColorVisionPicker({ vision, onChange }: ColorVisionPickerProps) {
  return (
    <div className="relative flex h-7 items-center rounded-sm text-text-secondary focus-within:outline focus-within:outline-2 focus-within:outline-accent hover:bg-accent-light">
      <Eye aria-hidden="true" className="pointer-events-none absolute left-1.5 h-4 w-4" />
      <select
        aria-label="Color vision preview"
        title="See the colors as people with color blindness do"
        value={vision ?? ''}
        onChange={(event) => onChange((event.target.value || null) as ColorVision | null)}
        className={`h-7 cursor-pointer appearance-none bg-transparent text-xs ${vision ? 'pl-7 pr-2 text-text-primary' : 'w-7 text-transparent'}`}
      >
        <option value="" className="text-text-primary">All colors</option>
        {COLOR_VISIONS.map(({ value, label }) => <option key={value} value={value} className="text-text-primary">{label}</option>)}
      </select>
    </div>
  );
}
