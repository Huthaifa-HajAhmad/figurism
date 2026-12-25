import { LABEL_CLASS } from "@/components/ui/field";
import type { MultiPanelLayoutGrid } from "@/lib/figures/types";
import type { CompositionControlProps } from "../composition";
import { computeCompositeLayout } from "@/lib/papers/layout-math";

const LAYOUTS: { value: MultiPanelLayoutGrid; label: string }[] = [
  { value: "1x1", label: "One panel" },
  { value: "1x2", label: "Side by side" },
  { value: "2x1", label: "Two stacked" },
  { value: "2x2", label: "Two by two" },
  { value: "1_top_2_bottom", label: "One above two" },
  { value: "2_top_1_bottom", label: "Two above one" },
  { value: "1x3", label: "Three in a row" },
  { value: "3x1", label: "Three stacked" },
  { value: "2x3", label: "Two rows of three" },
  { value: "3x2", label: "Three rows of two" },
];

const countRows = (grid: MultiPanelLayoutGrid) => new Set(computeCompositeLayout(grid, 100, 100).map(({ y }) => y)).size;

/** A good height for one, two and three rows of charts, in pixels. */
const HEIGHTS = [330, 600, 780];

/** With another number of rows, the old height would squeeze or stretch the charts. */
function changeLayout(from: MultiPanelLayoutGrid, to: MultiPanelLayoutGrid) {
  const rows = countRows(to);
  return { layoutGrid: to, ...(rows !== countRows(from) && { canvasHeight: HEIGHTS[rows - 1] }) };
}

/** A small drawing of the layout, made by the same calculation as the figure. */
function LayoutIcon({ grid }: { grid: MultiPanelLayoutGrid }) {
  return (
    <svg aria-hidden="true" width={36} height={26} className="flex-none fill-current">
      {computeCompositeLayout(grid, 36, 26, 2).map(({ slotIndex, x, y, width, height }) => (
        <rect key={slotIndex} x={x} y={y} width={width} height={height} rx={2} />
      ))}
    </svg>
  );
}

export function LayoutSection({ composition, onChange }: CompositionControlProps) {
  return (
    <div role="group" aria-label="Layout">
      <span className={LABEL_CLASS}>Layout</span>
      <div className="-mx-2 grid grid-cols-2 gap-1">
        {LAYOUTS.map(({ value, label }) => (
          <button
            key={value}
            type="button"
            aria-pressed={composition.layoutGrid === value}
            onClick={() => onChange(changeLayout(composition.layoutGrid, value))}
            className="flex items-center gap-2.5 rounded-md px-2 py-2 text-left text-xs text-text-secondary transition-colors hover:bg-surface aria-pressed:bg-accent-light aria-pressed:font-semibold aria-pressed:text-accent-hover"
          >
            <LayoutIcon grid={value} />
            <span className="text-text-primary">{label}</span>
          </button>
        ))}
      </div>
      <p className="mt-2 text-xs text-text-secondary">Drag a panel onto another one to swap them.</p>
    </div>
  );
}
