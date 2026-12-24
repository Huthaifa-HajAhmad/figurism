import React, { useLayoutEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { IconButton } from '@/components/ui/IconButton';

export type Place = Pick<DOMRect, 'left' | 'right' | 'top'>;

const GAP = 12;
const EDGE = 8;
/** The dock and the list of parts stand here. */
const DOCK_HEIGHT = 130;

interface Surroundings {
  stage: DOMRect;
  /** The figure. Its data should stay visible. */
  sheet: Pick<DOMRect, 'left' | 'right'>;
  /** The size of the window that needs a place. */
  box: { width: number; height: number };
}

/** The left edge for a window that stands beside something, or null when the stage has no space there. */
function findSide(beside: Pick<Place, 'left' | 'right'>, { stage, box }: Surroundings, isLeftBetter: boolean): number | null {
  const left = beside.left - GAP - box.width, right = beside.right + GAP;
  const fitting = [left, right].filter((x) => x >= stage.left + EDGE && x + box.width <= stage.right - EDGE);
  return (isLeftBetter ? fitting[0] : fitting.at(-1)) ?? null;
}

/**
 * The corner of the window. Beside the sheet it hides nothing, so that place is the best one.
 * Without space there, it stands beside the part, and else at the right edge.
 */
export function placeBeside(place: Place, around: Surroundings) {
  const { stage, sheet, box } = around;
  const isLeftBetter = place.left + place.right < sheet.left + sheet.right;
  const x = findSide(sheet, around, isLeftBetter) ?? findSide(place, around, false) ?? stage.right - box.width - EDGE;
  const y = Math.min(Math.max(place.top - 20, stage.top + EDGE), stage.bottom - box.height - DOCK_HEIGHT);
  return { left: x - stage.left, top: Math.max(y, stage.top + EDGE) - stage.top };
}

interface PopoverProps {
  label: string;
  /** What the window belongs to, in the coordinates of the browser window. */
  place: Place | null;
  /** The element with the figure. */
  sheetRef: React.RefObject<HTMLElement | null>;
  onClose: () => void;
  children: React.ReactNode;
}

/** A small window beside a part of the figure. It must stand in an element with a position. */
export function Popover({ label, place, sheetRef, onClose, children }: PopoverProps) {
  const ref = useRef<HTMLElement>(null);
  const [corner, setCorner] = useState({ left: 0, top: 0 });

  useLayoutEffect(() => {
    const move = () => {
      const { offsetParent, offsetWidth: width, offsetHeight: height } = ref.current!;
      if (!offsetParent) return;
      const stage = offsetParent.getBoundingClientRect();
      const sheet = sheetRef.current?.getBoundingClientRect() ?? stage;
      setCorner(placeBeside(place ?? { left: sheet.right, right: sheet.right, top: stage.top }, { stage, sheet, box: { width, height } }));
    };
    move();
    // The settings of another part can need more space, and then the window must move up.
    const observer = new ResizeObserver(move);
    observer.observe(ref.current!);
    return () => observer.disconnect();
  }, [place, sheetRef]);

  // The keyboard goes into the window and back again. In a list of tabs it stays there, because the arrow keys move between the tabs.
  useLayoutEffect(() => {
    const window = ref.current!;
    const before = document.activeElement;
    if (before?.matches('[role=tab]')) return;
    window.focus({ preventScroll: true });
    return () => {
      if (window.contains(document.activeElement) && before instanceof HTMLElement) before.focus({ preventScroll: true });
    };
  }, []);

  // The keys of the page do not work inside a text field, but Escape should close the window from there too.
  const closeWithEscape = (event: React.KeyboardEvent) => {
    if (event.key !== 'Escape') return;
    event.stopPropagation();
    onClose();
  };

  return (
    <section
      ref={ref}
      aria-label={label}
      tabIndex={-1}
      onKeyDown={closeWithEscape}
      style={corner}
      className="absolute z-20 max-h-[calc(100%-150px)] w-[276px] overflow-y-auto rounded-[13px] bg-surface-elevated p-4 shadow-float max-tablet:!inset-x-2 max-tablet:!bottom-[66px] max-tablet:!top-auto max-tablet:max-h-[42vh] max-tablet:w-auto"
    >
      <IconButton label="Close these settings" onClick={onClose} className="float-right -mr-1 -mt-1 ml-2">
        <X className="h-4 w-4" />
      </IconButton>
      {children}
    </section>
  );
}
