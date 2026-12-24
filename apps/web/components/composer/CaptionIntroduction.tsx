import { useId } from "react";
import { FIELD_CLASS, LABEL_CLASS } from "@/components/ui/field";
import type { CompositionControlProps } from "./composition";

export function CaptionIntroduction({ composition, onChange }: CompositionControlProps) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className={LABEL_CLASS}>First sentence of the caption</label>
      <textarea
        id={id}
        value={composition.captionIntroduction}
        onChange={(event) => onChange({ captionIntroduction: event.target.value })}
        rows={2}
        className={`${FIELD_CLASS} resize-none p-2`}
        placeholder="What the whole figure shows"
      />
    </div>
  );
}
