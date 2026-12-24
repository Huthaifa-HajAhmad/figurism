import React, { useState } from 'react';
import { ZoomControls } from '@/components/ui/ZoomControls';
import type { ColorVision } from '@/lib/color/color-vision';
import { ColorVisionFilter, ColorVisionPicker, VISION_FILTER } from './ColorVisionPicker';
import { DimensionLine } from './DimensionLine';
import { useStageFit } from './useStageFit';

interface StageProps {
  /** The size in pixels, before the zoom. Without a zoom, this area is visible at once. */
  figure: { width: number; height: number };
  /** In percent. Null means: as large as the space allows. */
  zoom: number | null;
  onZoomChange: (zoom: number | null) => void;
  /** What the line below the figure says about its size. A page has no such line. */
  size?: string;
  /** A message above the figure. */
  notice?: React.ReactNode;
  children: React.ReactNode;
}

/** The space of the figure. It shows the figure as a sheet of paper, with its printed width below. */
export function Stage({ figure, size, zoom, onZoomChange, notice, children }: StageProps) {
  const { ref, scale } = useStageFit(figure);
  const [vision, setVision] = useState<ColorVision | null>(null);
  const percent = zoom ?? Math.round(scale * 100);
  const shownScale = zoom === null ? scale : zoom / 100;

  return (
    <>
      <div ref={ref} data-scroll className="absolute inset-0 overflow-auto [scrollbar-gutter:stable]">
        <div className="flex min-h-full min-w-max flex-col items-center px-7 pb-[122px] pt-7">
          {notice}
          <div
            data-sheet
            style={{ zoom: shownScale, '--shown-scale': shownScale, viewTransitionName: 'sheet', filter: vision ? `url(#${VISION_FILTER})` : undefined } as React.CSSProperties}
            className="flex-none rounded-[3px] bg-surface-elevated shadow-lg"
          >
            {children}
          </div>
          {size && <DimensionLine width={figure.width * shownScale}>{size}</DimensionLine>}
        </div>
      </div>
      {vision && <ColorVisionFilter vision={vision} />}
      <div className="absolute right-3 top-3 z-10 flex max-w-[calc(100%-1.5rem)] items-center rounded-md bg-surface-elevated p-0.5 shadow-float">
        {vision && <span role="status" className="px-2 text-xs text-text-secondary">Preview. The export keeps all colors.</span>}
        <ColorVisionPicker vision={vision} onChange={setVision} />
      </div>
      <div className="stage-zoom absolute bottom-4 right-3 z-10 rounded-md bg-surface-elevated p-0.5 shadow-float">
        <ZoomControls zoom={percent} onChange={onZoomChange} min={25} max={300} step={15} />
      </div>
    </>
  );
}
