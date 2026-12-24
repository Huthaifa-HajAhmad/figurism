import { PalettePicker } from "@/components/editor/PalettePicker";
import { LABEL_CLASS } from "@/components/ui/field";
import type { Paper } from "@/lib/papers/paper";

interface PaperColorsProps {
  paletteId: Paper["paletteId"];
  onChange: (paletteId: Paper["paletteId"]) => void;
}

/** One choice for every chart in every figure of the paper. */
export function PaperColors({ paletteId, onChange }: PaperColorsProps) {
  return (
    <div role="group" aria-label="Colors of the whole paper">
      <span className={LABEL_CLASS}>Colors of the whole paper</span>
      <button
        type="button"
        aria-pressed={paletteId === null}
        onClick={() => onChange(null)}
        className="mb-1 w-full rounded-md px-2 py-2 text-left text-xs font-semibold transition-colors hover:bg-surface aria-pressed:bg-accent-light"
      >
        Each chart keeps its own
      </button>
      <PalettePicker selectedId={paletteId ?? ""} onSelect={onChange} />
    </div>
  );
}
