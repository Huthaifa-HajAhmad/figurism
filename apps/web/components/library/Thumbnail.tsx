import React, { useRef } from 'react';
import Link from 'next/link';
import { DimensionLine } from '@/components/workspace/DimensionLine';
import { pxToMm } from '@/lib/charts/resolve-dimensions';
import { useIsNear } from './useIsNear';

/** All figures use one scale, so that their real sizes can be compared: 1.42 pixels for each millimetre. */
const SCALE = 1.42 * pxToMm(1);

interface ThumbnailProps {
  /** The printed size in pixels. */
  size: { width: number; height: number };
  address: string;
  /** What the link opens, for screen readers. */
  label: string;
  /** The drawing in its printed size. A long list draws only what is near the visible part of the page. */
  children: React.ReactNode;
  /** Draws the picture as soon as this element is near, for a row that is needed as a whole. */
  area?: React.RefObject<Element | null>;
}

/** A small picture of a figure, with its printed width below. */
export function Thumbnail({ size: { width, height }, address, label, children, area }: ThumbnailProps) {
  const ref = useRef<HTMLDivElement>(null);
  const isNear = useIsNear(area ?? ref);
  return (
    <div className="flex-none">
      <div
        ref={ref}
        style={{ width: width * SCALE, height: height * SCALE }}
        className="relative overflow-hidden rounded-[3px] bg-surface-elevated shadow-[0_0_0_1px_var(--color-border)] transition-shadow focus-within:shadow-[0_0_0_2px_var(--color-accent)] hover:shadow-[0_0_0_2px_var(--color-accent)]"
      >
        {/* The picture is not for the keyboard or a screen reader. The link above it opens the figure. */}
        <div inert style={{ zoom: SCALE, width, height }}>{isNear && children}</div>
        <Link href={address} aria-label={label} className="absolute inset-0" />
      </div>
      <DimensionLine width={width * SCALE}>{Math.round(pxToMm(width))} mm</DimensionLine>
    </div>
  );
}
