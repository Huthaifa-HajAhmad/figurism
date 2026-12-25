import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { CircleCheck, Trash2, TriangleAlert } from 'lucide-react';
import { CompositeCanvas } from '@/components/composer/CompositeCanvas';
import { layOutFigure } from '@/components/composer/composition';
import { usePageFixes } from '@/components/composer/usePageFixes';
import { IconButton } from '@/components/ui/IconButton';
import { chartsOf, useChartTables, type ChartTables } from '@/components/papers/useChartTables';
import { resolveChartDimensions } from '@/lib/charts/resolve-dimensions';
import type { ChartRecord } from '@/lib/figures/types';
import { figureAddress, journalName, paperName, sizeOf, type Paper, type PaperFigure } from '@/lib/papers/paper';
import { Thumbnail } from './Thumbnail';

/** The library only counts what is to fix. The repairs are on the page of the figure. */
const NO_TOOLS = { openPanel: () => {}, assign: () => {}, setCaptionNote: () => {} };

interface FigureThumbnailProps {
  paper: Paper;
  figure: PaperFigure;
  number: number;
  charts: ChartRecord[];
  onCount: (figureId: string, openFixes: number) => void;
  rowRef: React.RefObject<HTMLOListElement | null>;
}

type PictureProps = Pick<FigureThumbnailProps, 'paper' | 'figure' | 'charts' | 'onCount'>;

/** It is only there when the row comes near, so the tables of the other papers are not loaded. */
function FigurePicture({ charts, ...props }: PictureProps) {
  const tables = useChartTables(chartsOf([props.figure], charts));
  return tables.hasLoaded && <CheckedPicture {...props} tables={tables} />;
}

function CheckedPicture({ paper, figure, tables: { charts, isLoading }, onCount }: Omit<PictureProps, 'charts'> & { tables: ChartTables }) {
  const canvasRef = useRef<HTMLDivElement>(null);
  const layout = useMemo(() => layOutFigure(paper, figure, charts, isLoading), [paper, figure, charts, isLoading]);
  return (
    <>
      <CompositeCanvas ref={canvasRef} layout={layout} figure={figure} paletteId={paper.paletteId} />
      <FixCounter layout={layout} figure={figure} canvasRef={canvasRef} onCount={onCount} />
    </>
  );
}

function FigureThumbnail({ paper, figure, number, charts, onCount, rowRef }: FigureThumbnailProps) {
  return (
    <li>
      <Thumbnail
        size={{ width: resolveChartDimensions(sizeOf(paper.journal, figure)).width, height: figure.canvasHeight }}
        address={figureAddress(paper, figure)}
        label={`Open figure ${number} of ${paperName(paper)}`}
        area={rowRef}
      >
        <FigurePicture paper={paper} figure={figure} charts={charts} onCount={onCount} />
      </Thumbnail>
      <p className="mt-1 font-semibold">Figure {number}</p>
    </li>
  );
}

/** Checks the small picture. It stands next to the drawing, so it starts together with it. */
function FixCounter({ layout, figure, canvasRef, onCount }: Pick<FigureThumbnailProps, 'figure' | 'onCount'> & {
  layout: ReturnType<typeof layOutFigure>; canvasRef: React.RefObject<HTMLDivElement | null>;
}) {
  const { isReady, open } = usePageFixes(layout, figure, canvasRef, NO_TOOLS);
  useEffect(() => {
    if (isReady) onCount(figure.id, open.length);
  }, [isReady, open.length, figure.id, onCount]);
  return null;
}

function FixState({ count }: { count: number }) {
  if (count === 0) return <p className="flex items-center gap-1.5 font-medium text-success"><CircleCheck className="h-[18px] w-[18px]" />Nothing to fix</p>;
  return (
    <p className="flex items-center gap-1.5 font-medium text-warning">
      <TriangleAlert className="h-[18px] w-[18px]" />{count} {count === 1 ? 'thing' : 'things'} to fix
    </p>
  );
}

/** One row of the library: what is said about a group of charts, and their pictures in one line. */
export function LibraryRow({ about, label, children }: { about: React.ReactNode; label: string; children: React.ReactNode }) {
  return (
    <section aria-label={label} className="grid grid-cols-[290px_minmax(0,1fr)] gap-11 border-t border-border px-12 pb-9 pt-8 max-laptop:grid-cols-[220px_minmax(0,1fr)] max-laptop:gap-7 max-tablet:grid-cols-1 max-tablet:gap-5 max-tablet:px-5">
      <div>{about}</div>
      {children}
    </section>
  );
}

export const STRIP_CLASS = 'flex items-end gap-[26px] overflow-x-auto p-1';

export function PaperRow({ paper, charts, onDelete }: { paper: Paper; charts: ChartRecord[]; onDelete: () => void }) {
  const [counts, setCounts] = useState<Record<string, number>>({});
  const onCount = useCallback((figureId: string, count: number) => setCounts((known) => ({ ...known, [figureId]: count })), []);
  // The number of fixes belongs to all figures, also to those that the user must scroll to.
  const rowRef = useRef<HTMLOListElement>(null);
  const isCounted = paper.figures.every(({ id }) => id in counts);

  return (
    <LibraryRow
      label={paperName(paper)}
      about={
        <>
          <h2 className="mb-2 break-words text-[21px] font-semibold leading-[1.22]">
            <Link href={figureAddress(paper, paper.figures[0])} className="hover:text-accent">{paperName(paper)}</Link>
          </h2>
          <p className="mb-3.5 text-text-secondary">{journalName(paper.journal)}</p>
          {isCounted && <FixState count={paper.figures.reduce((sum, { id }) => sum + counts[id], 0)} />}
          <IconButton label={`Delete the paper ${paperName(paper)}`} tooltip="Delete the paper" isDanger onClick={onDelete} className="-ml-1.5 mt-3">
            <Trash2 className="h-4 w-4" />
          </IconButton>
        </>
      }
    >
      <ol ref={rowRef} className={STRIP_CLASS}>
        {paper.figures.map((figure, index) => (
          <FigureThumbnail key={figure.id} paper={paper} figure={figure} number={index + 1} charts={charts} onCount={onCount} rowRef={rowRef} />
        ))}
      </ol>
    </LibraryRow>
  );
}
