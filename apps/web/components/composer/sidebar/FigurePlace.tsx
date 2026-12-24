import { ArrowDown, ArrowUp, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { LABEL_CLASS } from "@/components/ui/field";
import type { Composer } from "../useComposer";

interface FigurePlaceProps {
  composer: Composer;
  onMove: (step: 1 | -1) => void;
  onRemove: () => void;
}

/** The place of the figure in the paper gives it its number. */
export function FigurePlace({ composer: { paper: { figures }, composition }, onMove, onRemove }: FigurePlaceProps) {
  const index = figures.indexOf(composition);
  if (figures.length === 1) return null;
  return (
    <div role="group" aria-label="Place in the paper">
      <span className={LABEL_CLASS}>Place in the paper</span>
      <div className="flex flex-wrap gap-1.5">
        <Button disabled={index === 0} onClick={() => onMove(-1)}><ArrowUp className="h-4 w-4" />Earlier</Button>
        <Button disabled={index === figures.length - 1} onClick={() => onMove(1)}><ArrowDown className="h-4 w-4" />Later</Button>
        <Button variant="quiet" onClick={onRemove}><Trash2 className="h-4 w-4" />Remove figure</Button>
      </div>
      <p className="mt-2 text-xs text-text-secondary">The charts of a removed figure stay in &quot;Unsorted&quot;.</p>
    </div>
  );
}
