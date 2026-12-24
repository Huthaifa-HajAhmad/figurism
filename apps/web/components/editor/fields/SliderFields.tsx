import React from 'react';
import { usePrintSize } from './print-size';
import { RangeInput, type RangeProps } from './RangeInput';

/** A slider with its value at the right side: a size, or a number with another unit. */
export function SliderField({ unit, ...range }: RangeProps & { unit?: string }) {
  const printSize = usePrintSize();
  return (
    <div>
      <div className="flex justify-between gap-2 mb-1 text-xs">
        <span className="font-medium">{range.label}</span>
        <span className="text-text-secondary">{unit ? `${range.value}${unit}` : printSize(range.value)}</span>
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
      <span className="block mb-1 text-xs font-medium">
        {range.label} <span className="font-normal text-text-secondary">({printSize(range.value)})</span>
      </span>
      <RangeInput {...range} />
    </div>
  );
}
