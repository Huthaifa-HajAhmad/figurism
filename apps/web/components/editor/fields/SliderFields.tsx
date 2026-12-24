import React from 'react';
import { usePrintSize } from './print-size';
import { RangeInput, type RangeProps } from './RangeInput';

/** A slider with its value at the right side: a size, or a number with another unit. */
export function SliderField({ unit, ...range }: RangeProps & { unit?: string }) {
  const printSize = usePrintSize();
  return (
    <div>
      <div className="flex justify-between items-center mb-1">
        <span className="text-xs font-medium text-gray-600">{range.label}</span>
        <span className="text-xs font-mono text-gray-600">{unit ? `${range.value}${unit}` : printSize(range.value)}</span>
      </div>
      <RangeInput {...range} />
    </div>
  );
}

/** The smaller version for panels with a grey background. */
export function PanelSliderField(range: RangeProps) {
  const printSize = usePrintSize();
  return (
    <div>
      <div className="flex justify-between text-[11px] text-gray-600 mb-1">
        <span>{range.label}</span>
        <span className="font-mono">{printSize(range.value)}</span>
      </div>
      <RangeInput {...range} />
    </div>
  );
}

/** A slider for narrow columns. The value stands in the label. */
export function CompactSliderField(range: RangeProps) {
  const printSize = usePrintSize();
  return (
    <div>
      <span className="text-[11px] text-gray-600 block mb-1">{range.label} ({printSize(range.value)})</span>
      <RangeInput {...range} />
    </div>
  );
}
